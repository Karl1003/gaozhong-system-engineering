# 收件箱 · 新产物唯一入口

以后对话里做出来的东西，先放这里，不再直接写旧工具箱、`应用-v2`、`legacy` 或任何版本目录。

## 交付格式

每次新建一个文件夹：`收件箱/YYYYMMDD-主题/`，至少包含：

```text
manifest.json       # 目标区、标题、来源、版本、文件清单
README.md           # 这东西是什么、怎么用、验收点
files/              # 实际文件；保持相对路径
```

`manifest.json`：

```json
{
  "title": "文档转 Markdown",
  "target": "toolbox",
  "version": "0.1.0",
  "source": "对话/工具制作",
  "entry": "files/index.html",
  "notes": "本机服务依赖 tools/doc-convert",
  "checks": ["node --check 通过", "本地 HTTP 200"]
}
```

`target` 只允许：`knowledge`（解行相应）、`toolbox`（巧传成范）、`build`（法依程式）、`app`（工作台壳）。

## 接入规则

1. 工作台助手先读 `manifest.json` 和 `README.md`，确认目标区与入口。
2. 内容进 `源/` 或 `工具链/` 的对应源；`应用/` 只放壳与配置。
3. 跑 `build-config.ps1` 与 `build-web.ps1`，通过隐私门禁和语法检查。
4. 接入后在 `manifest.json` 把 `status` 改为五态之一：`待验收` / `待并入` / `已接入` / `证据保留` / `已归档`（规则与期限见 `状态机与淘汰规则.md`；校验 `node 应用/scripts/inbox-check.mjs`）。
5. `已接入` 只留原件追溯，零引用且超期列为归档候选；移出前先在 `吸收台账.md` 留一行再进 `归档/`；不直接删原件。
6. 线上部署只在用户明确要求时出包，每周最多一次；手机版只在用户明确要求时更新。

## 不再做的事

- 不直接改 `E:\Projects\utility-toolbox`；该目录已退出。
- 不新建 `应用-v2`、`legacy`、旧版本静态包。
- 不把过程截图、候选稿、测试输出留在产品根目录。
