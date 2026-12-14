#!/usr/bin/env node
// probes/verify-workbuddy-tool-forwarding.mjs
//
// WorkBuddy 渠道 MVP 的核心判据（离线、不消耗积分、不需要 DSH 运行）：
//   1. DSH 下发的 tools 定义必须原样转发到 WorkBuddy 上游；
//   2. tool_choice:"none" 时才移除 tools（上游契约，不是通用剥离）；
//   3. 上游流式返回的 tool_calls 必须原样到达 shim 的调用方（DSH 侧据此执行工具）。
//
// 这三条成立 => "在 DSH 里选 WorkBuddy 模型、用 WorkBuddy 积分、跑 DSH 工具"
// 的协议链路在插件侧是通的；剩余变量只有上游模型是否支持 function calling。
// 探针里的 ANY_MODEL 是占位符：模型 id 走各平台动态目录，不绑定任何具体模型。
//
// 用法：node probes/verify-workbuddy-tool-forwarding.mjs

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..");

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

// —— 宿主包桩：只覆盖本模块顶层 import，保证离线可跑 ——
const stubDir = fs.mkdtempSync(path.join(os.tmpdir(), "wb-tool-fwd-"));
const specNames = {
  "@deepseek-ai/dsh-home-paths": ["resolveDshHome"],
  "@deepseek-ai/dsh-llm": ["resolveRetryPolicy"],
  "@deepseek-ai/dsh-llm-pi-ai": ["PiAiAdapter"],
  "@earendil-works/pi-ai": ["createProvider"],
  "@earendil-works/pi-ai/api/openai-completions.lazy": ["openAICompletionsApi"],
  "@deepseek-ai/dsh-atomic-write": ["withFileLock", "writeFileAtomic"],
  "@deepseek-ai/schemastery": ["Schema"],
};
const stubMap = {};
for (const [spec, names] of Object.entries(specNames)) {
  const file = path.join(stubDir, spec.replace(/[@/]/g, "_") + ".mjs");
  const mk = 'const mk=(n)=>{const f=function(){return f};return f};\n';
  const body = spec === "@deepseek-ai/dsh-home-paths"
    ? `export const resolveDshHome = () => ${JSON.stringify(path.join(os.homedir(), ".dsh"))};\nexport default { resolveDshHome };\n`
    : mk + names.map((n) => `export const ${n}=mk(${JSON.stringify(n)});`).join("\n") + "\nexport default new Proxy({},{get:()=>mk(\"d\")});\n";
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
const { createWorkBuddyShim } = mod;

const TOOLS = [
  {
    type: "function",
    function: {
      name: "read_file",
      description: "读取本地文件",
      parameters: { type: "object", properties: { path: { type: "string" } }, required: ["path"] },
    },
  },
];

async function withShim(upstreamSse, fn) {
  const captured = [];
  const server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      captured.push(JSON.parse(raw));
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      res.write(upstreamSse);
      res.end();
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  const store = {
    resolve: async () => ({ accessToken: "tok", domain: `127.0.0.1:${port}`, protocol: "http", uid: "u" }),
    refreshIfDue: async () => ({ accessToken: "tok", domain: `127.0.0.1:${port}`, protocol: "http", uid: "u" }),
  };
  const client = {
    chatStream: async (cred, body, signal) => {
      const res = await fetch(`http://127.0.0.1:${port}/v2/chat/completions`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body, signal,
      });
      return res.ok ? { ok: true, response: res } : { ok: false, status: res.status, kind: "client", message: await res.text() };
    },
  };
  const shim = createWorkBuddyShim({
    store, client,
    catalog: { current: () => [] },
    logger: { warn() {}, info() {}, error() {} },
  });
  await shim.ready;
  const base = shim.baseUrl();
  try {
    await fn({
      async post(bodyObj) {
        const res = await fetch(`${base}/v1/chat/completions`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${shim.token()}` },
          body: JSON.stringify(bodyObj),
        });
        return { status: res.status, text: await res.text() };
      },
      captured,
    });
  } finally {
    await shim.close();
    server.close();
  }
}

await ok("1. tools 定义原样转发到上游（不被剥离）", async () => {
  await withShim('data: {"choices":[{"delta":{"content":"ok"},"finish_reason":null}]}\n\ndata: [DONE]\n\n', async ({ post, captured }) => {
    const res = await post({ model: "ANY_MODEL", stream: true, messages: [{ role: "user", content: "读一下文件" }], tools: TOOLS, tool_choice: "auto" });
    assert(res.status === 200, `shim 返回 ${res.status}: ${res.text.slice(0, 160)}`);
    assert(captured.length === 1, "上游未收到请求");
    assert(JSON.stringify(captured[0].tools) === JSON.stringify(TOOLS), "tools 定义被改写或剥离");
    assert(captured[0].tool_choice === "auto", "tool_choice 被改写");
  });
});

await ok("2. tool_choice:none 时移除 tools（上游契约，非通用剥离）", async () => {
  await withShim('data: [DONE]\n\n', async ({ post, captured }) => {
    await post({ model: "ANY_MODEL", stream: true, messages: [{ role: "user", content: "你好" }], tools: TOOLS, tool_choice: "none" });
    assert(captured.length === 1, "上游未收到请求");
    assert(captured[0].tools === undefined, "tool_choice:none 时 tools 仍在");
    assert(captured[0].tool_choice === undefined, "tool_choice:none 应被移除");
  });
});

const TOOL_CALL_SSE = [
  'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_1","type":"function","function":{"name":"read_file","arguments":""}}]},"finish_reason":null}]}\n\n',
  'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"arguments":"{\\"path\\":\\"a.txt\\"}"}}]},"finish_reason":null}]}\n\n',
  'data: {"choices":[{"delta":{},"finish_reason":"tool_calls"}]}\n\n',
  "data: [DONE]\n\n",
].join("");
await ok("3. 上游 tool_calls 流式帧原样到达 DSH 侧", async () => {
  await withShim(TOOL_CALL_SSE, async ({ post }) => {
    const res = await post({ model: "ANY_MODEL", stream: true, messages: [{ role: "user", content: "读一下文件" }], tools: TOOLS, tool_choice: "auto" });
    assert(res.status === 200, `shim 返回 ${res.status}`);
    assert(res.text.includes("tool_calls"), "tool_calls 帧未到达调用方");
    assert(res.text.includes("read_file"), "工具名丢失");
    assert(res.text.includes('"finish_reason":"tool_calls"'), "finish_reason 未透传");
  });
});

fs.rmSync(stubDir, { recursive: true, force: true });
await chain;
console.log(`\nverify-workbuddy-tool-forwarding: ${passed} 通过 / ${failed} 失败  [src=${REPO}]`);
process.exitCode = failed ? 1 : 0;
