/**
 * 平台适配器描述符 —— 多智能体平台统一接入的骨架。
 *
 * 设计边界：
 * - 这里只描述「有哪些平台、各自提供什么能力、代码入口在哪」，不 import 任何宿主包，
 *   因此可以被离线探针直接读取，不会触发 DSH 运行时。
 * - 真正的协议实现仍在各 `providers/<platform>/index.js`；本文件不替代它们。
 * - 模型 id 不写死：每个适配器必须声明 `modelIdSource: "dynamic-catalog"`，
 *   模型目录由平台适配器在运行时发现。新增平台时禁止把某个模型名写进注册表。
 */

export const CAPABILITIES = Object.freeze(["listModels", "chat", "credits", "checkin"]);
export const ADAPTER_STATUS = Object.freeze(["mvp", "experimental", "planned", "deprecated"]);

/**
 * 当前平台清单。顺序即产品呈现顺序；新增平台在此追加一条描述符即可。
 */
export const PLATFORM_ADAPTERS = Object.freeze([
  Object.freeze({
    id: "workbuddy",
    label: "WorkBuddy",
    kind: "subscription",
    entry: "./providers/workbuddy/index.js",
    capabilities: Object.freeze(["listModels", "chat", "credits", "checkin"]),
    status: "mvp",
    modelIdSource: "dynamic-catalog",
    credentialSource: "local-desktop-auth",
    toolsTransport: "openai-tools-passthrough",
    note: "WorkBuddy 账户结算；工具定义与 tool_calls 走 DSH 原生链路。",
  }),
  Object.freeze({
    id: "trae",
    label: "Trae CN",
    kind: "subscription",
    entry: "./providers/trae/index.js",
    capabilities: Object.freeze(["listModels", "chat", "credits", "checkin"]),
    status: "experimental",
    modelIdSource: "dynamic-catalog",
    credentialSource: "local-desktop-export",
    toolsTransport: "openai-tools-translate",
    note: "工具调用已有端到端实测记录；待纳入统一框架验证矩阵。",
  }),
  Object.freeze({
    id: "qoder",
    label: "Qoder CN",
    kind: "subscription",
    entry: "./providers/qoder/index.js",
    capabilities: Object.freeze(["listModels", "chat", "credits", "checkin"]),
    status: "experimental",
    modelIdSource: "dynamic-catalog",
    credentialSource: "pat-or-local-session",
    toolsTransport: "openai-tools-passthrough",
    note: "上游支付类请求依赖 Cosy-ClientType 等私有头，细节留在 provider 内。",
  }),
]);

/**
 * 候选平台（尚未实现，不做能力承诺）。
 *
 * 信息来源是工程内部已核实的资料，不是开源代码；因此这里只登记「线索与证据路径」，
 * 不复制任何第三方源码，也不把未验证的能力写进 PLATFORM_ADAPTERS。
 */
export const CANDIDATE_PLATFORMS = Object.freeze([
  Object.freeze({
    id: "dumate",
    label: "百度搭子 DuMate",
    status: "planned",
    evidence: "E:/高中系统工程/学业工作台/收件箱/20261213-开源复用/报告.md",
    clue: "内核为 opencode；dumate-opencode.exe run 存在；本地千帆代理 127.0.0.1:<随机端口>/api/qianfanproxy/v1，需 token",
    blocker: "CLI 实测报 no such column: config；端口随机且需鉴权，未接入",
  }),
  Object.freeze({
    id: "codebuddy",
    label: "CodeBuddy CN",
    status: "planned",
    evidence: "https://deepseek-plugin.org/zh/plugins/shaokeyibb/dsh-plugin-product-subagents",
    clue: "公开资料显示可用 cbc --acp 作为 ACP 客户端被探测",
    blocker: "这是子代理能力，不等于模型 provider；需另行确认是否可走同一模型入口",
  }),
]);

/** 候选平台校验：只校验线索形状，不承诺任何能力。 */
export function validateCandidate(candidate) {
  const errors = [];
  if (candidate === null || typeof candidate !== "object" || Array.isArray(candidate)) {
    return { ok: false, errors: ["candidate must be an object"] };
  }
  if (typeof candidate.id !== "string" || !/^[a-z][a-z0-9-]{0,31}$/.test(candidate.id)) {
    errors.push("id must be lowercase, <=32 chars");
  }
  if (candidate.status !== "planned") errors.push("candidate status must be planned");
  if (typeof candidate.evidence !== "string" || candidate.evidence.trim() === "") {
    errors.push("evidence must be a non-empty path or URL");
  }
  if (typeof candidate.clue !== "string" || candidate.clue.trim() === "") {
    errors.push("clue must be a non-empty string");
  }
  return { ok: errors.length === 0, errors };
}

/** 按 id 取描述符；未注册返回 undefined。 */
export function adapterById(id) {
  return PLATFORM_ADAPTERS.find((entry) => entry.id === id);
}

/**
 * 校验一条适配器描述符。返回 `{ ok, errors }`，不抛异常，便于探针逐条列举。
 * 校验的是**契约形状**，不是协议正确性；协议正确性归各 provider 的探针。
 */
export function validateAdapter(descriptor) {
  const errors = [];
  if (descriptor === null || typeof descriptor !== "object" || Array.isArray(descriptor)) {
    return { ok: false, errors: ["descriptor must be an object"] };
  }
  if (typeof descriptor.id !== "string" || !/^[a-z][a-z0-9-]{0,31}$/.test(descriptor.id)) {
    errors.push("id must be lowercase, <=32 chars");
  }
  if (typeof descriptor.label !== "string" || descriptor.label.trim() === "") {
    errors.push("label must be a non-empty string");
  }
  if (typeof descriptor.entry !== "string" || !descriptor.entry.startsWith("./providers/")) {
    errors.push("entry must point into ./providers/");
  }
  if (!ADAPTER_STATUS.includes(descriptor.status)) {
    errors.push(`status must be one of ${ADAPTER_STATUS.join(", ")}`);
  }
  if (descriptor.modelIdSource !== "dynamic-catalog") {
    errors.push("modelIdSource must be dynamic-catalog (no hardcoded model ids)");
  }
  if (!Array.isArray(descriptor.capabilities) || !CAPABILITIES.every((c) => descriptor.capabilities.includes(c))) {
    errors.push(`capabilities must include ${CAPABILITIES.join(", ")}`);
  }
  return { ok: errors.length === 0, errors };
}

/** 一次性校验全部已注册描述符。 */
export function validateAll() {
  return PLATFORM_ADAPTERS.map((descriptor) => ({ id: descriptor.id, ...validateAdapter(descriptor) }));
}
