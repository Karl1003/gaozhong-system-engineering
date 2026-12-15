import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const cfgPath = path.join(here, "config.json");
const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
if (process.env.LLM_BRIDGE_UPSTREAM) cfg.upstream.baseUrl = process.env.LLM_BRIDGE_UPSTREAM;

function loadKey() {
  const envKey = process.env[cfg.upstream.apiKeyEnv] || process.env.OPENAI_API_KEY || "";
  if (envKey.trim()) return envKey.trim();
  const f = path.join(here, cfg.upstream.apiKeyFile || "key.txt");
  if (fs.existsSync(f)) {
    const raw = fs.readFileSync(f, "utf8").trim();
    if (raw) return raw;
  }
  return "";
}

function upstreamUrl(p) {
  return cfg.upstream.baseUrl.replace(/\/+$/, "") + p;
}

function mapModel(m) {
  if (!m) return cfg.upstream.model;
  return cfg.mapModels[m] || cfg.upstream.model;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { "content-type": "application/json; charset=utf-8", "content-length": Buffer.byteLength(body) });
  res.end(body);
}

function anthropicToOpenAI(body) {
  const messages = [];
  if (body.system) {
    const sys = typeof body.system === "string" ? body.system : body.system.map((b) => b.text || "").join("\n");
    if (sys) messages.push({ role: "system", content: sys });
  }
  for (const m of body.messages || []) {
    if (typeof m.content === "string") {
      messages.push({ role: m.role, content: m.content });
      continue;
    }
    const textParts = [];
    const toolCalls = [];
    const toolResults = [];
    for (const block of m.content || []) {
      if (block.type === "text") textParts.push(block.text);
      else if (block.type === "tool_use") toolCalls.push({ id: block.id, type: "function", function: { name: block.name, arguments: JSON.stringify(block.input || {}) } });
      else if (block.type === "tool_result") {
        const c = typeof block.content === "string" ? block.content : (block.content || []).map((x) => x.text || "").join("\n");
        toolResults.push({ role: "tool", tool_call_id: block.tool_use_id, content: c });
      }
    }
    for (const tr of toolResults) messages.push(tr);
    if (m.role === "assistant" && toolCalls.length) {
      messages.push({ role: "assistant", content: textParts.join("\n") || null, tool_calls: toolCalls });
    } else if (textParts.length) {
      messages.push({ role: m.role, content: textParts.join("\n") });
    }
  }
  const out = { model: mapModel(body.model), messages, max_tokens: body.max_tokens || 4096, stream: !!body.stream };
  if (body.temperature != null) out.temperature = body.temperature;
  if (body.tools && body.tools.length) {
    out.tools = body.tools.map((t) => ({ type: "function", function: { name: t.name, description: t.description || "", parameters: t.input_schema || { type: "object", properties: {} } } }));
  }
  if (body.tool_choice) {
    if (body.tool_choice.type === "auto") out.tool_choice = "auto";
    else if (body.tool_choice.type === "any") out.tool_choice = "required";
    else if (body.tool_choice.type === "tool") out.tool_choice = { type: "function", function: { name: body.tool_choice.name } };
  }
  return out;
}

function stopReason(r) {
  if (r === "length") return "max_tokens";
  if (r === "tool_calls") return "tool_use";
  return "end_turn";
}

async function anthropicNonStream(res, payload, key) {
  const r = await fetch(upstreamUrl("/chat/completions"), {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer " + key },
    body: JSON.stringify(payload),
  });
  const text = await r.text();
  if (!r.ok) return sendJson(res, r.status, { type: "error", error: { type: "upstream_error", message: text.slice(0, 800) } });
  const data = JSON.parse(text);
  const msg = data.choices?.[0]?.message || {};
  const content = [];
  if (msg.content) content.push({ type: "text", text: msg.content });
  for (const tc of msg.tool_calls || []) {
    let input = {};
    try { input = JSON.parse(tc.function.arguments || "{}"); } catch { input = {}; }
    content.push({ type: "tool_use", id: tc.id, name: tc.function.name, input });
  }
  sendJson(res, 200, {
    id: "msg_" + (data.id || Date.now()),
    type: "message",
    role: "assistant",
    model: payload.model,
    content: content.length ? content : [{ type: "text", text: "" }],
    stop_reason: stopReason(data.choices?.[0]?.finish_reason),
    stop_sequence: null,
    usage: { input_tokens: data.usage?.prompt_tokens || 0, output_tokens: data.usage?.completion_tokens || 0 },
  });
}

async function anthropicStream(res, payload, key) {
  const r = await fetch(upstreamUrl("/chat/completions"), {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer " + key },
    body: JSON.stringify(payload),
  });
  if (!r.ok) {
    const t = await r.text();
    return sendJson(res, r.status, { type: "error", error: { type: "upstream_error", message: t.slice(0, 800) } });
  }
  res.writeHead(200, { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache", connection: "keep-alive" });
  const emit = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  emit("message_start", { type: "message_start", message: { id: "msg_" + Date.now(), type: "message", role: "assistant", model: payload.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 0, output_tokens: 0 } } });
  emit("content_block_start", { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } });
  let index = 0;
  let openText = true;
  const toolBuf = new Map();
  let finish = "stop";
  const decoder = new TextDecoder();
  let buf = "";
  for await (const chunk of r.body) {
    buf += decoder.decode(chunk, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() || "";
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const raw = line.slice(5).trim();
      if (!raw || raw === "[DONE]") continue;
      let j;
      try { j = JSON.parse(raw); } catch { continue; }
      const d = j.choices?.[0] || {};
      if (d.finish_reason) finish = d.finish_reason;
      const delta = d.delta || {};
      if (delta.content) emit("content_block_delta", { type: "content_block_delta", index, delta: { type: "text_delta", text: delta.content } });
      for (const tc of delta.tool_calls || []) {
        const k = tc.index ?? 0;
        const cur = toolBuf.get(k) || { id: "", name: "", args: "" };
        if (tc.id) cur.id = tc.id;
        if (tc.function?.name) cur.name = tc.function.name;
        if (tc.function?.arguments) cur.args += tc.function.arguments;
        toolBuf.set(k, cur);
      }
    }
  }
  if (openText) emit("content_block_stop", { type: "content_block_stop", index });
  let i = 1;
  for (const [, t] of toolBuf) {
    if (!t.name) continue;
    emit("content_block_start", { type: "content_block_start", index: i, content_block: { type: "tool_use", id: t.id || "toolu_" + Date.now() + i, name: t.name, input: {} } });
    emit("content_block_delta", { type: "content_block_delta", index: i, delta: { type: "input_json_delta", partial_json: t.args || "{}" } });
    emit("content_block_stop", { type: "content_block_stop", index: i });
    i++;
  }
  emit("message_delta", { type: "message_delta", delta: { stop_reason: stopReason(finish), stop_sequence: null }, usage: { output_tokens: 0 } });
  emit("message_stop", { type: "message_stop" });
  res.end();
}

async function openaiProxy(req, res, key) {
  const body = await readBody(req);
  let parsed = {};
  try { parsed = JSON.parse(body || "{}"); } catch { return sendJson(res, 400, { error: { message: "invalid json" } }); }
  parsed.model = mapModel(parsed.model);
  const r = await fetch(upstreamUrl("/chat/completions"), {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer " + key },
    body: JSON.stringify(parsed),
  });
  res.writeHead(r.status, { "content-type": r.headers.get("content-type") || "application/json", "cache-control": "no-cache" });
  if (r.body) for await (const c of r.body) res.write(c);
  res.end();
}

function authOk(req) {
  const h = req.headers["authorization"] || "";
  return true;
}

const keyWarn = () => {
  if (!loadKey()) console.log("[llm-bridge] 未配置上游密钥：把 key 写进 key.txt 或设置环境变量 " + cfg.upstream.apiKeyEnv);
};

const anthropicServer = http.createServer(async (req, res) => {
  try {
    if (req.method === "GET" && (req.url === "/health" || req.url === "/")) return sendJson(res, 200, { ok: true, mode: "anthropic->openai", upstream: cfg.upstream.baseUrl, key: loadKey() ? "set" : "missing" });
    if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });
    const key = loadKey();
    if (!key) return sendJson(res, 401, { type: "error", error: { type: "authentication_error", message: "上游密钥未配置：写入 key.txt 或设置 " + cfg.upstream.apiKeyEnv } });
    const raw = await readBody(req);
    const body = JSON.parse(raw || "{}");
    if (!body.messages) return sendJson(res, 400, { type: "error", error: { type: "invalid_request_error", message: "messages required" } });
    const payload = anthropicToOpenAI(body);
    if (payload.stream) return anthropicStream(res, payload, key);
    return anthropicNonStream(res, payload, key);
  } catch (e) {
    sendJson(res, 500, { type: "error", error: { type: "bridge_error", message: String(e && e.message || e) } });
  }
});

const openaiServer = http.createServer(async (req, res) => {
  try {
    if (req.method === "GET" && (req.url === "/health" || req.url === "/")) return sendJson(res, 200, { ok: true, mode: "openai-passthrough", upstream: cfg.upstream.baseUrl, key: loadKey() ? "set" : "missing" });
    if (req.method === "GET" && req.url.startsWith("/v1/models")) return sendJson(res, 200, { object: "list", data: [{ id: cfg.upstream.model, object: "model" }, { id: "deepseek-chat", object: "model" }, { id: "deepseek-reasoner", object: "model" }] });
    if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });
    const key = loadKey();
    if (!key) return sendJson(res, 401, { error: { message: "上游密钥未配置：写入 key.txt 或设置 " + cfg.upstream.apiKeyEnv } });
    return openaiProxy(req, res, key);
  } catch (e) {
    sendJson(res, 500, { error: { message: String(e && e.message || e) } });
  }
});

anthropicServer.listen(cfg.anthropicPort, "127.0.0.1", () => console.log(`[llm-bridge] anthropic  http://127.0.0.1:${cfg.anthropicPort}`));
openaiServer.listen(cfg.port, "127.0.0.1", () => console.log(`[llm-bridge] openai     http://127.0.0.1:${cfg.port}/v1`));
keyWarn();