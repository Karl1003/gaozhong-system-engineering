#!/usr/bin/env node
// scripts/verify-dsh-load.mjs
//
// 零额度装载检查：调用 DSH CLI 的 --dump-config，只组合配置、不启动会话、不发模型请求。
// 能证明：① 插件已进入目标 profile 的 bundle 链；② 没有 incompatible-version 门控错误。
// 不能证明：apply() 运行时无错、模型可用——那需要真实启动或用户授权的冒烟。
//
// 可用环境变量覆盖路径：
//   DSH_EXE, DSH_BIN, DSH_PROFILE, DSH_PLUGIN_NAME
//
// 用法：node scripts/verify-dsh-load.mjs

import { spawnSync } from "node:child_process";

const DSH_EXE = process.env.DSH_EXE ?? "D:\\Deepseek Harness\\DeepSeek Harness.exe";
const DSH_BIN = process.env.DSH_BIN ?? "D:\\Deepseek Harness\\resources\\app.asar\\dsh\\node_modules\\@deepseek-ai\\dsh\\lib\\bin.js";
const PROFILE = process.env.DSH_PROFILE ?? "web";
const PLUGIN = process.env.DSH_PLUGIN_NAME ?? "dsh-workbuddy-trae-qoder-connect";

let passed = 0;
let failed = 0;
const check = (label, cond, detail = "") => {
  if (cond) {
    passed++;
    console.log(`PASS ${label}`);
  } else {
    failed++;
    console.error(`FAIL ${label}${detail === "" ? "" : `\n  ${detail}`}`);
  }
};

function run(args) {
  return spawnSync(DSH_EXE, [DSH_BIN, ...args], {
    encoding: "utf8",
    timeout: 120000,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
    windowsHide: true,
  });
}

const version = run(["--version"]);
const versionText = `${version.stdout ?? ""}${version.stderr ?? ""}`.trim();
check("DSH CLI 可执行", version.status === 0 && versionText !== "", `status=${version.status}, out=${versionText.slice(0, 200)}`);
if (versionText !== "") console.log(`  dsh version: ${versionText}`);

const dump = run(["--profile", PROFILE, "--dump-config"]);
const out = `${dump.stdout ?? ""}${dump.stderr ?? ""}`;
check(`profile ${PROFILE} 配置组合成功`, dump.status === 0, `status=${dump.status}, out=${out.slice(0, 400)}`);
check("插件出现在 bundle 链中", out.includes(PLUGIN), `未找到 ${PLUGIN}`);
check("无 incompatible-version 门控错误", !out.includes("incompatible-version"), out.slice(0, 400));

console.log(`\nverify-dsh-load: ${passed} 通过 / ${failed} 失败  [profile=${PROFILE}, plugin=${PLUGIN}]`);
console.log("说明：本脚本不启动会话、不发模型请求，额度消耗为 0。");
process.exitCode = failed ? 1 : 0;
