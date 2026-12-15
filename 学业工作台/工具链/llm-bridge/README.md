# llm-bridge：本地模型桥

给 Claude Code 和 Codex 提供「无官方账号也能用」的统一入口：把两家协议翻译成 OpenAI 兼容请求，转发给任意一个上游。

## 端口与协议

| 端口 | 协议 | 谁用 |
| --- | --- | --- |
| 8791 | Anthropic `/v1/messages`（含 SSE 流式） | Claude Code（`~/.claude/settings.json` 已指向它） |
| 8788 | OpenAI `/v1/chat/completions`（透传） | Codex（`~/.codex/config.toml` 的 `local-bridge`） |

## 用起来只差一个密钥

上游默认 DeepSeek 官方：`https://api.deepseek.com/v1`。任选一种方式给密钥：

- 在 `key.txt` 里写一行密钥（不入库）
- 或设置环境变量 `DEEPSEEK_API_KEY`

换上游（Wetokens、其他中转）只改 `config.json` 的 `upstream.baseUrl` 与 `upstream.model`，模型映射在 `mapModels`。Wetokens 的 OpenAI 兼容前缀是 `https://wetokens-api.wetokens.cn/wetokens/v1/openai/v1`。

## 启动

双击 `start.cmd`，或：

```
node server.mjs
```

健康检查：`http://127.0.0.1:8791/health`、`http://127.0.0.1:8788/health`，返回里 `key` 为 `missing` 就是还没配密钥。

## 已验证

- 非流式 Anthropic → OpenAI 转换：内容、stop_reason、usage 正确
- 流式 Anthropic SSE：message_start / content_block_delta / content_block_stop / message_delta / message_stop 全序列正确
- 工具调用：OpenAI `tool_calls` ↔ Anthropic `tool_use` / `tool_result` 双向映射
- OpenAI 透传：`/v1/models` 与 `/v1/chat/completions` 均可用

## 边界

- 只做协议翻译，不代理图像与音频输入。
- 流式工具参数按整段一次性下发（Anthropic 允许单块 `input_json_delta`）。
- 上游密钥错误时，原样返回上游状态码与消息，不吞错。