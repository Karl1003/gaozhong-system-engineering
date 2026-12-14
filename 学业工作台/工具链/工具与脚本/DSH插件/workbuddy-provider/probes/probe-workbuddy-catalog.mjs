#!/usr/bin/env node
// probes/probe-workbuddy-catalog.mjs
//
// L3：读 WorkBuddy 真实模型目录（只读、零额度）。
// 用插件自身的凭据解封 + 上游 /v3/config 解析代码，不打印任何令牌，不写凭据文件。
// 只读 GET 配置接口，不调用任何模型，不产生积分消耗。
//
// 用法：node probes/probe-workbuddy-catalog.mjs

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..");
const VAR = path.join(REPO, "lib", "providers", "workbuddy", "variants-CnrmSn0Q.js");

// 跨设备探测：优先环境变量；否则从 WorkBuddy 自己的 marker / 标准凭据目录推断。
// marker 形如 v10:win32:<ver>:<exe>:<versionsDir>:<app>:user:<ts>:<exts>，
// 盘符冒号会截断通用正则，这里按冒号分段后重组 exe = [3] + ':' + [4] 下的实际二进制。
function detectElectron() {
  try {
    const settings = JSON.parse(fs.readFileSync(path.join(os.homedir(), ".workbuddy", "settings.json"), "utf8"));
    const marker = settings.officeFileAssociationsRepairMarker;
    if (typeof marker !== "string") return undefined;
    // marker: v10:win32:<ver>:<exe>:<versionsDir>:<app>:user:<ts>:<exts>
    // exe 段含盘符冒号，先取 exe 段，再从 versionsDir 里遍历找真正带
    // workbuddyStorage binding 的 WorkBuddy-app.exe（启动器 WorkBuddy.exe 不行）。
    const m = /^v\d+:win32:[\d.]+:(.+?):([A-Za-z]:[^:]*):[^:]+:[^:]+:\d+:/u.exec(marker);
    const candidates = [];
    if (m && m[1]) candidates.push(m[1]);
    if (m && m[2]) {
      const dir = m[2];
      candidates.push(path.join(dir, "WorkBuddy-app.exe"));
      try {
        for (const d of fs.readdirSync(dir)) {
          const sub = path.join(dir, d);
          if (fs.statSync(sub).isDirectory()) candidates.push(path.join(sub, "WorkBuddy-app.exe"));
        }
      } catch {}
    }
    // 命中 WorkBuddy-app.exe 才算有效（启动器没有 storage binding）
    return candidates.find((p) => p && fs.existsSync(p) && /WorkBuddy-app\.exe$/iu.test(p));
  } catch { return undefined; }
}
function detectAuth() {
  const candidates = [
    path.join(process.env.LOCALAPPDATA ?? "", "CodeBuddyExtension", "Data", "Public", "auth", "workbuddy-desktop.info"),
    path.join(os.homedir(), ".workbuddy", "auth", "workbuddy-desktop.info"),
  ];
  return candidates.find((p) => p && fs.existsSync(p));
}
const EXE = process.env.WORKBUDDY_ELECTRON_BIN ?? detectElectron();
const AUTH = process.env.WORKBUDDY_AUTH_FILE ?? detectAuth();

// 宿主包桩（只覆盖顶层 import；本探针不调用这些函数）
const stubDir = fs.mkdtempSync(path.join(os.tmpdir(), "wb-catalog-"));
const mk = "const mk=(n)=>{const f=function(){return f};return f};\n";
const specs = {
  "@deepseek-ai/dsh-atomic-write": mk + "export const withFileLock=mk('withFileLock');export const writeFileAtomic=mk('writeFileAtomic');\nexport default {};\n",
  "@deepseek-ai/dsh-home-paths": `export const resolveDshHome=()=>${JSON.stringify(path.join(os.homedir(), ".dsh"))};\nexport default {resolveDshHome};\n`,
};
const stubMap = {};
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

const v = await import(pathToFileURL(VAR).href);
// 源码用压缩别名导出：E=AtRestKeyProvider, b=CredentialStore, n=CN_VARIANT,
// _=Catalog, g=CN兜底
const WorkBuddyAtRestKeyProvider = v.E;
const WorkBuddyCredentialStore = v.b;
const CN_VARIANT = v.n;
const WorkBuddyCatalog = v._;
const WorkBuddyUpstreamClient = v.D;
const FALLBACK_WORKBUDDY_MODELS = v.g;

const fail = (msg) => { console.error("L3 FAIL:", msg); process.exitCode = 1; };

if (!fs.existsSync(EXE)) { fail(`Electron 不存在: ${EXE}`); process.exit(1); }
if (!fs.existsSync(AUTH)) { fail(`凭据不存在: ${AUTH}`); process.exit(1); }

const keyProvider = new WorkBuddyAtRestKeyProvider({ electronPath: EXE });
const store = new WorkBuddyCredentialStore({
  variant: CN_VARIANT,
  desktopPath: AUTH,
  keyProvider,
  refresh: async () => { throw new Error("L3 只读探针不执行令牌刷新"); },
});
let credential;
try {
  credential = await store.current();
} catch (e) {
  fail(`凭据解封失败: ${e?.message ?? e}`);
  process.exit(1);
}
if (!credential || typeof credential.accessToken !== "string") {
  fail("解封后无 accessToken");
  process.exit(1);
}

console.log("凭据: 解封成功（令牌不输出）");
console.log("区域:", credential.domain);
console.log("账户:", credential.uid === undefined ? "未标注" : "已标注");

const upstream = new WorkBuddyUpstreamClient();
if (process.env.L3_DEBUG === "1") {
  console.log("Upstream 原型方法:", Object.getOwnPropertyNames(Object.getPrototypeOf(upstream)).join(", "));
}
let models;
try {
  models = await upstream.fetchModels(credential);
} catch (e) {
  fail(`/v3/config 拉取失败: ${e?.message ?? e}`);
  process.exit(1);
}

console.log(`\n目录来源: ${upstream.lastCatalog?.source ?? "unknown"}`);
console.log(`真实模型数: ${models.length}`);
console.log("\n| id | 名称 | 上下文 | 倍率 | 免费 | 图 | 思考档 |");
console.log("|---|---|---:|---|---|---|---|");
for (const m of models) {
  const id = m.id ?? "?";
  const name = (m.name ?? "").replace(/\|/g, "/");
  const ctx = m.contextWindow ?? "";
  const rate = m.billing?.credits ?? "";
  const free = m.billing?.free === true ? "是" : "否";
  const img = m.supportsImages === true ? "是" : "否";
  const efforts = (m.reasoning?.supportedEfforts ?? []).join("/") || "—";
  console.log(`| ${id} | ${name} | ${ctx} | ${rate} | ${free} | ${img} | ${efforts} |`);
}

const ids = new Set(models.map((m) => m.id));
const watch = ["hy4std", "hy4flash-free", "hy4flash", "deepseek-v4.1-flash", "hy4-preview", "hy3"];
console.log("\n关注模型核对:");
for (const id of watch) console.log(`  ${id}: ${ids.has(id) ? "命中" : "不在真实目录"}`);

console.log(`\n内置兜底名单数: ${FALLBACK_WORKBUDDY_MODELS.length}`);
console.log("  兜底 id:", FALLBACK_WORKBUDDY_MODELS.map((m) => m.id).join(", "));

fs.rmSync(stubDir, { recursive: true, force: true });
console.log("\nL3 完成：只读 GET 配置接口，未调用模型，额度消耗 0。");
