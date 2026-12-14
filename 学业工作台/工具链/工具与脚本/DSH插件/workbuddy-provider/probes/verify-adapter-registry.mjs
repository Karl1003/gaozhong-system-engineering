#!/usr/bin/env node
// probes/verify-adapter-registry.mjs
//
// 钉死「多平台框架」的注册契约：
//   1. 每个平台描述符都通过 validateAdapter；
//   2. WorkBuddy 已注册且标记为 mvp；
//   3. 不得把具体模型名写进注册表（模型必须走动态目录）；
//   4. validateAdapter 能抓出缺能力、写死模型 id、非法 status。
//
// 用法：node probes/verify-adapter-registry.mjs

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..");
const REGISTRY_FILE = path.join(REPO, "lib", "adapters", "registry.js");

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

const mod = await import(new URL(`file://${REGISTRY_FILE.replace(/\\/g, "/")}`).href);
const { PLATFORM_ADAPTERS, CANDIDATE_PLATFORMS, validateAdapter, validateCandidate, validateAll, adapterById, CAPABILITIES } = mod;

await ok("1. 全部已注册描述符通过契约校验", async () => {
  const results = validateAll();
  assert(results.length > 0, "注册表为空");
  const bad = results.filter((r) => !r.ok);
  assert(bad.length === 0, `不合法描述符：${JSON.stringify(bad)}`);
});

await ok("2. WorkBuddy 已注册且处于 mvp", async () => {
  const wb = adapterById("workbuddy");
  assert(wb !== undefined, "未注册 workbuddy");
  assert(wb.status === "mvp", `workbuddy status=${wb.status}，期望 mvp`);
  assert(wb.capabilities.includes("chat"), "workbuddy 缺少 chat 能力");
  assert(wb.toolsTransport === "openai-tools-passthrough", "workbuddy 工具透传标记不符");
});

await ok("3. 注册表源码里没有写死的具体模型名", async () => {
  const src = fs.readFileSync(REGISTRY_FILE, "utf8");
  const bad = src.match(/\bHY\d[\w-]*\b|\bdeepseek-v[\w.-]*\b|\bglm-[\w.-]*\b|\bkimi-[\w.-]*\b/gi);
  assert(bad === null, `注册表出现具体模型名：${bad?.join(", ")}`);
  for (const a of PLATFORM_ADAPTERS) {
    assert(a.modelIdSource === "dynamic-catalog", `${a.id} 未声明动态模型目录`);
  }
});

await ok("4. 契约校验能抓出缺能力 / 写死模型 / 非法状态", async () => {
  const base = adapterById("workbuddy");
  const noChat = { ...base, capabilities: CAPABILITIES.filter((c) => c !== "chat") };
  assert(validateAdapter(noChat).ok === false, "缺 chat 能力竟通过校验");
  const hardcode = { ...base, modelIdSource: "hardcoded:HY4-Flash" };
  assert(validateAdapter(hardcode).ok === false, "写死模型 id 竟通过校验");
  const badStatus = { ...base, status: "unknown" };
  assert(validateAdapter(badStatus).ok === false, "非法 status 竟通过校验");
});

await ok("5. 候选平台只登记线索，不冒充已实现适配器", async () => {
  assert(CANDIDATE_PLATFORMS.length > 0, "候选平台列表为空");
  for (const c of CANDIDATE_PLATFORMS) {
    const result = validateCandidate(c);
    assert(result.ok, `${c.id} 候选描述符不合法：${result.errors.join(", ")}`);
    assert(c.status === "planned", `${c.id} 不应标记为已实现`);
    assert(c.capabilities === undefined, `${c.id} 尚未实现，不得声明 capabilities`);
  }
  const bad = { ...CANDIDATE_PLATFORMS[0], status: "mvp" };
  assert(validateCandidate(bad).ok === false, "候选平台标成 mvp 竟通过校验");
});

await chain;
console.log(`\nverify-adapter-registry: ${passed} 通过 / ${failed} 失败  [src=${REPO}]`);
process.exitCode = failed ? 1 : 0;
