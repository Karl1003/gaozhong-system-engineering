#!/usr/bin/env node
// probes/verify-workbuddy-apply.mjs
//
// 沙箱模拟 DSH 宿主加载 WorkBuddy provider：
//   - 用桩宿主包 + 临时 DSH_HOME（绝不读真实凭据）
//   - 调 apply(ctx, {})，观察 registerAdapter / webServer.register / emit
//   - 不发任何真实模型请求，额度消耗为 0
//
// 用法：node probes/verify-workbuddy-apply.mjs

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..");
const home = fs.mkdtempSync(path.join(os.tmpdir(), "wb-apply-"));

let passed = 0;
let failed = 0;
let chain = Promise.resolve();
const ok = (label, fn) => {
  chain = chain.then(async () => {
    try {
      await fn();
      passed++;
    } catch (e) {
      failed++;
      console.error(`FAIL ${label}\n  ${e?.message ?? e}`);
    }
  });
};
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

// —— 宿主包桩 ——
const stubDir = path.join(home, "stubs");
fs.mkdirSync(stubDir, { recursive: true });
const mk = "const mk=(n)=>{const f=function(){return f};return f};\n";
const stubMap = {};
const specs = {
  "@deepseek-ai/dsh-home-paths": `export const resolveDshHome = () => ${JSON.stringify(home)};\nexport default { resolveDshHome };\n`,
  "@deepseek-ai/dsh-llm": mk + "export const resolveRetryPolicy=mk('resolveRetryPolicy');\nexport default new Proxy({},{get:()=>mk('d')});\n",
  "@deepseek-ai/dsh-llm-pi-ai": mk + "export class PiAiAdapter { constructor(...a){this.args=a} }\nexport default { PiAiAdapter };\n",
  "@earendil-works/pi-ai": mk + "export const createProvider=mk('createProvider');\nexport default new Proxy({},{get:()=>mk('d')});\n",
  "@earendil-works/pi-ai/api/openai-completions.lazy": mk + "export const openAICompletionsApi=mk('openAICompletionsApi');\nexport default { openAICompletionsApi };\n",
  "@deepseek-ai/dsh-atomic-write": mk + "export const withFileLock=mk('withFileLock');export const writeFileAtomic=mk('writeFileAtomic');\nexport default {};\n",
};
for (const [spec, body] of Object.entries(specs)) {
  const file = path.join(stubDir, spec.replace(/[@/]/g, "_") + ".mjs");
  fs.writeFileSync(file, body);
  stubMap[spec] = file;
}
const loaderFile = path.join(stubDir, "loader.mjs");
fs.writeFileSync(
  loaderFile,
  `import { pathToFileURL } from "node:url";\nconst map=${JSON.stringify(stubMap)};\nexport async function resolve(s,c,n){ if(map[s]) return {url:pathToFileURL(map[s]).href,shortCircuit:true,format:"module"}; return n(s,c) }\n`,
);
const { register } = await import("node:module");
register(new URL(`file://${loaderFile.replace(/\\/g, "/")}`).href, import.meta.url);

const mod = await import(pathToFileURL(path.join(REPO, "lib", "providers", "workbuddy", "index.js")).href);

// —— 假宿主 ctx ——
const adapters = [];
const routes = [];
const emits = [];
const errors = [];
const cleanups = [];
const logger = {
  info() {}, warn() {},
  error(...a) { errors.push(a.map(String).join(" ")); },
};
const ctx = {
  logger,
  llm: {
    registerAdapter(ids, adapter) {
      const entry = { ids, adapter };
      adapters.push(entry);
      return () => { entry.released = true; };
    },
  },
  webServer: {
    register(route) {
      routes.push(route);
      return () => {};
    },
  },
  get() { return undefined; },
  emit(event) { emits.push(event); },
  effect(fn) {
    try {
      const cleanup = fn();
      if (typeof cleanup === "function") cleanups.push(cleanup);
    } catch {}
  },
  inject(names, cb) { if (typeof cb === "function") cb(ctx); },
};

const handle = mod.apply(ctx, {});
// 等 startVariant / ctx.inject 的异步注册完成，最多 2 秒
for (let i = 0; i < 40 && (adapters.length === 0 || routes.length === 0); i++) {
  await new Promise((r) => setTimeout(r, 50));
}

await ok("1. apply 返回 workbuddy 句柄", async () => {
  assert(handle && handle.kind === "workbuddy", `handle=${JSON.stringify(handle)}`);
});

await ok("2. 至少一个 provider adapter 注册成功", async () => {
  assert(adapters.length > 0, "registerAdapter 未被调用");
  const ids = adapters.flatMap((a) => a.ids).join(",");
  assert(ids.includes("workbuddy"), `注册 id 不含 workbuddy：${ids}`);
});

await ok("3. adapter 暴露模型列表 / 聊天入口", async () => {
  const adapter = adapters[0].adapter;
  const keys = Object.keys(adapter ?? {});
  assert(keys.length > 0, `adapter 无公开成员：${keys}`);
  const modeled = adapters.some((a) => a.adapter && (typeof a.adapter.listModels === "function" || "models" in a.adapter));
  assert(modeled, `未找到模型入口，adapter keys=${keys.join(",")}`);
});

await ok("4. 注册了 WorkBuddy 状态/签到路由", async () => {
  for (let i = 0; i < 40 && routes.length === 0; i++) await new Promise((r) => setTimeout(r, 50));
  assert(routes.length > 0, "webServer.register 未被调用");
  const paths = routes.map((r) => JSON.stringify(r)).join(" ");
  assert(paths.includes("workbuddy"), `路由里没有 workbuddy：${paths.slice(0, 300)}`);
});

await ok("5. apply 过程无宿主错误日志", async () => {
  assert(errors.length === 0, `errors=${errors.join(" | ").slice(0, 400)}`);
});

await chain;

// 清理：释放 adapter / 关闭 shim / 删临时目录
await Promise.all(cleanups.map(async (fn) => { try { await fn(); } catch {} }));
fs.rmSync(home, { recursive: true, force: true });

console.log(`\nverify-workbuddy-apply: ${passed} 通过 / ${failed} 失败  [src=${REPO}]`);
console.log(`  adapters=${adapters.length}, routes=${routes.length}, emits=${emits.length}, errors=${errors.length}`);
process.exit(failed ? 1 : 0);
