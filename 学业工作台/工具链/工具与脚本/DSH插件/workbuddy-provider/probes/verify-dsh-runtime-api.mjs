#!/usr/bin/env node
// probes/verify-dsh-runtime-api.mjs
//
// 对照当前安装的 DSH，确认本插件引用的宿主导出仍存在。
// 用 DSH 自带的 Electron Node 从 app.asar 直接 import 宿主包，不启动会话、不发模型请求。
//
// 用法：node probes/verify-dsh-runtime-api.mjs
// 可用 DSH_EXE / DSH_ASAR 覆盖默认路径。

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DSH_EXE = process.env.DSH_EXE ?? "D:\\Deepseek Harness\\DeepSeek Harness.exe";
const DSH_ASAR = process.env.DSH_ASAR ?? "D:\\Deepseek Harness\\resources\\app.asar";

const script = `
import('node:url').then(async (u) => {
  const b = ${JSON.stringify(DSH_ASAR.replace(/\\/g, "/"))} + '/dsh/node_modules/';
  const specs = {
    llm: b + '@deepseek-ai/dsh-llm/lib/index.js',
    llmpi: b + '@deepseek-ai/dsh-llm-pi-ai/lib/index.js',
    pi: b + '@earendil-works/pi-ai/dist/index.js',
    lazy: b + '@earendil-works/pi-ai/dist/api/openai-completions.lazy.js',
  };
  const names = {
    llm: 'resolveRetryPolicy',
    llmpi: 'PiAiAdapter',
    pi: 'createProvider',
    lazy: 'openAICompletionsApi',
  };
  const out = { node: process.version, exports: {} };
  for (const [key, p] of Object.entries(specs)) {
    try {
      const m = await import(u.pathToFileURL(p).href);
      out.exports[key] = Object.hasOwn(m, names[key]);
    } catch (e) {
      out.exports[key] = false;
      out.error = String(e?.message ?? e);
    }
  }
  console.log('JSON_RESULT=' + JSON.stringify(out));
}).catch((e) => console.log('JSON_RESULT=' + JSON.stringify({ error: String(e?.message ?? e) })));
`;

const run = spawnSync(DSH_EXE, ["-e", script], {
  encoding: "utf8",
  timeout: 120000,
  env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
  windowsHide: true,
});

let passed = 0;
let failed = 0;
const check = (label, cond, detail = "") => {
  if (cond) { passed++; console.log(`PASS ${label}`); }
  else { failed++; console.error(`FAIL ${label}${detail ? `\n  ${detail}` : ""}`); }
};

const text = `${run.stdout ?? ""}${run.stderr ?? ""}`;
const line = text.split("\n").find((l) => l.startsWith("JSON_RESULT="));
let result = {};
try { result = JSON.parse(line?.slice("JSON_RESULT=".length) ?? "{}"); } catch {}

check("DSH 内置 Node 可执行", run.status === 0 && result.node !== undefined, text.slice(0, 300));
for (const [key, name] of Object.entries({
  llm: "resolveRetryPolicy",
  llmpi: "PiAiAdapter",
  pi: "createProvider",
  lazy: "openAICompletionsApi",
})) {
  check(`宿主导出 ${name}`, result.exports?.[key] === true, `result=${JSON.stringify(result)}`);
}

const manifest = JSON.parse(fs.readFileSync(path.join(REPO, "package.json"), "utf8"));
check("engines.dsh 已声明且覆盖 0.3.0-rc.1", typeof manifest.engines?.dsh === "string" && manifest.engines.dsh.includes("0.3"), JSON.stringify(manifest.engines));

console.log(`\nverify-dsh-runtime-api: ${passed} 通过 / ${failed} 失败  [node=${result.node ?? "unknown"}]`);
console.log("说明：只 import 宿主包检查导出，不加载插件、不发模型请求，额度消耗为 0。");
process.exit(failed ? 1 : 0);
