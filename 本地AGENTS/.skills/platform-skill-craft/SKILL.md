---
name: platform-skill-craft
description: 经验转化为 skill 的编写与跨平台适配规范：把一次任务经验或多平台资源库里的做法沉淀成项目 Skill（什么该做成 skill、SKILL.md 写法、脚本/参考件放置、校验打包、名册登记、豆包/千问/搭子/Qoder/Trae/WorkBuddy/马维斯 的工具差异替换）。用户说“做成 skill”“沉淀经验”“写个技能”“把工作流变成 skill”“skill 怎么适配不同平台”时使用。
---

# 经验转化为 Skill

## 一、先判断该不该做成 skill

同时满足才做，否则只记台账：
1. **重复**：同类任务已出现 ≥2 次，或明确会按周/按学期重复。
2. **可判定**：有明确触发词、输入、输出和验收标准；能用脚本闸门验证的写成脚本。
3. **可复用**：换一个学科/教材/批次仍成立，不是一次性答案。
4. **不膨胀**：能并入现有 skill 的优先并入（例如符号处理合并为 `textbook-symbols`）；项目技能总数保持有限，新增前先查 `数据收集\技能库\技能总览.csv` 是否已有同类。

## 二、目录规范（`本地AGENTS\.skills\<name>\`）

```text
<name>/
├── SKILL.md            # 唯一顶层文件；frontmatter 只写 name + description
├── scripts\            # 可执行脚本放这里，顶层不放 .py/.ps1
├── references\         # 长说明、映射表、平台差异
└── assets\             # 模板、骨架
```

- `name` 用小写连字符，与目录名一致。
- `description` 公式：**做什么 + 覆盖对象/触发场景 + 用户会怎么说**。写清触发词，AI 才选得中；不超过三句。
- 正文先给入口命令/步骤，再给判断规则和边界；不写空话，不复制大段平台原文，引用路径即可。
- 脚本必须可独立运行（`python script.py --help` 能跑），路径从脚本位置推导，不写死盘符。
- 项目内“单一实现”：能用 `skill-packager` 校验就不另写校验器；能用 `platform-library-lookup` 查料就不复制索引。

## 三、发布与登记（缺一不算完成）

1. 校验：`node 本地AGENTS\.skills\skill-packager\scripts\pack-skills.mjs --validate`（FAIL 0）。
2. 登记名册：`学业工作台\工作台账\智能体团队名册.md` 的「项目技能登记」加一行。
3. 刷新统一技能库：`python 数据收集\技能库\_整理\build_skill_index.py`，确认 `技能索引.json` 收录。
4. 记账：`学业工作台\工作台账\未完成.md` 写一行；涉及代码/契约时按 `AGENTS.md` 走构建与闸门。

## 四、从多平台经验提炼 skill 的方法

1. **按主题聚合，不按来源平台建 skill**：把千问/豆包/搭子/Qoder/Trae/WorkBuddy/马维斯的同类做法合成一个（例：工作台搭建 → `platform-workbench-blueprint`；资源检索 → `platform-library-lookup`；资源入库 → `resource-preset`）。
2. **平台差异进 references**：工具名、安装路径、专有依赖写入 `references\cross-platform-adaptation.md`，正文只留通用步骤。
3. **保留出处**：在 SKILL.md 末尾列参考路径（`数据收集\平台资源库\...`），便于回溯核验；不把平台快照拷贝进 skill。
4. **写清红线**：高中六科全学段长期覆盖、当前必修一优先深化、已有非必修一保留；自产题库隔离、不自动部署、手机版不主动处理、不改旧工具箱；桌面应用不设网站式字节硬上限，体积/耗时仅作性能观察。

## 参考

- `references\cross-platform-adaptation.md`：六平台技能格式、路径与工具替换表
- `references\office-routing-pattern.md`：WorkBuddy 办公技能“先路由再执行”与插件 skills/agents/hooks 分工，含本工程落地与自检（写文档/表格/教材处理类技能前读）
- `references\operation-to-skill-pattern.md`：马维斯“操作录制→技能沉淀”的本地化用法（重复任务事件流→技能草稿→校验登记；不接录屏工具）
- `本地AGENTS\.skills\skill-packager\SKILL.md`：校验与打包命令
- `数据收集\技能库\README.md`：835 个技能统一入口
