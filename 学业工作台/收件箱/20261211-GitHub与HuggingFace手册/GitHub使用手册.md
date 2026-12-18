# GitHub 使用手册

> 本机实测：2026-12-11 · Windows · GitHub Desktop 3.7.1 · git 2.56.1
> 所有"实测"结论都跑过命令，未验证的会标注"待验证"。

---

## 0 先把三个名字分清楚

新手最卡的不是操作，是这三个词混在一起。

| 名字 | 是什么 | 长什么样 | 你要不要直接碰 |
|---|---|---|---|
| **Git** | 版本管理程序，装在系统里 | 命令行，黑框 | 不用碰，Desktop 替你调 |
| **GitHub** | 网站，仓库的托管地 | 网页 | 只在搜索、看说明时用 |
| **GitHub Desktop** | GitHub 官方桌面客户端 | 一个窗口程序 | 日常九成操作都在这 |

**结论：你已经装齐了。** 不存在"还缺一个 GitHub 的软件"—— GitHub Desktop 就是官方客户端。

---

## 1 本机现状（实测，不用再猜）

### 1.1 账号

| 项 | 值 |
|---|---|
| GitHub 用户名 | `Karl1003` |
| 提交用邮箱 | `example@users.noreply.github.com` |
| 登录状态 | 已登录（Windows 凭据管理器存有 `api.github.com/Karl1003`） |

**已登录的意思**：推送时不会让你反复输密码，Desktop 自己管凭据。

### 1.2 各站点连通性

| 地址 | 用途 | 实测结果 |
|---|---|---|
| github.com | 网站主页、网页看代码 | ✅ 通（200） |
| api.github.com | 登录、Desktop 与 GitHub 通信 | ✅ 通 |
| codeload.github.com | 下载仓库压缩包 | ✅ 通 |
| raw.githubusercontent.com | 图片、零散文件、Obsidian 插件元数据 | ❌ 连接被断（IP 正常，是链路被掐，改 hosts 无效）|
| gh-proxy.org | 加速中转 | ✅ 通，实测可下载 |
| ghproxy.net | 旧加速站 | ❌ 已失效 |
| gh.llkk.cc / hub.gitmirror.com / ghproxy.com | 其他镜像 | ❌ 全部失效 |

### 1.3 已修复的问题（2026-12-11）

原 `~/.gitconfig` 里有一条失效规则，把所有克隆请求强制丢进已死的 `ghproxy.net`：

```
url."https://ghproxy.net/https://github.com/".insteadOf = "https://github.com/"
```

**后果**：Clone / Fetch 100% 超时，但 Push 正常（因为另一条规则把推送拉回了直连）—— 表现为"能推不能拉"，极容易误判成"我不会用"。

**已处理**：规则移除，原文件备份在 `C:\Users\21724\.gitconfig.20261211备份`。修完实测克隆一个小仓库 **2.5 秒成功**。

### 1.4 结论

- 克隆、推送：**直连可走**，不需要任何加速器
- 只有 `raw.githubusercontent.com` 相关的东西（图片预览、Obsidian 插件市场）需要走 `gh-proxy.org` 中转

---

## 2 界面中英对照（照着认）

窗口分三块：**左上选仓库，中间看改动，底部写说明**。

### 2.1 顶栏

| 英文 | 中文 | 干什么 |
|---|---|---|
| **Current repository** | 当前仓库 | 点开切换你在管哪个文件夹 |
| **Current branch · main** | 当前分支 · main | 主分支，先别动 |
| **Fetch origin** | 检查远端有没有更新 | 只查，不改文件 |
| **Pull origin** | 把远端更新拉下来 | 有更新时才出现 |
| **Push origin** | 把本地提交传上去 | ⭐ 最常点 |
| **Publish repository** | 首次上传到 GitHub | 只在新建仓库后出现一次 |

### 2.2 左侧两个标签

| 英文 | 中文 | 说明 |
|---|---|---|
| **Changes** | 改动 | 显示哪些文件被改、加、删 |
| **History** | 历史 | 每次提交的记录，可回滚 |

改动标记：`+` 新增、`-` 删除、`M` 修改（黄块）。绿行是新增内容，红行是删掉的内容。

### 2.3 底部提交区

| 英文 | 中文 | 注意 |
|---|---|---|
| **Summary (required)** | 提交摘要（必填） | 一句话说清这次改了什么 |
| **Description** | 详细说明 | 可留空 |
| **Commit to main** | 提交到 main | ⭐ 存到本地 |
| **Amend last commit** | 修改上一次提交 | 少量补充时用 |
| **Undo** | 撤销（仅限刚提交的那次） | 安全 |
| **Discard changes** | 丢弃改动 | ⚠️ 直接删掉你的修改，**不可恢复** |

### 2.4 File 菜单常用项

| 英文 | 中文 |
|---|---|
| **New repository…** | 新建仓库（本地建一个受管理的文件夹） |
| **Add local repository…** | 把已有的普通文件夹纳入管理 |
| **Clone repository…** | 从 GitHub 下载别人的/自己的仓库 |
| **Options…** | 设置（账号在 `Accounts` 页） |

### 2.5 Repository 菜单（都带快捷键）

| 英文 | 中文 |
|---|---|
| **Open in Visual Studio Code** | 用 VS Code 打开（Ctrl+Shift+A） |
| **Show in Explorer** | 在资源管理器打开文件夹（Ctrl+Shift+F） |
| **View on GitHub** | 浏览器打开网页版（Ctrl+Shift+G） |

### 2.6 最容易搞混的一对

| | Commit | Push |
|---|---|---|
| 中文 | 提交（存档） | 推送（上传） |
| 作用 | 存到**本地电脑** | 传到**GitHub 网站** |
| 不做的后果 | 改动没有存档点 | 网页上看不到任何东西 |

**只 Commit 不 Push，等于白干。** 这是第一大坑。

---

## 3 第一次使用：从登录到发上网

### 步骤 0 · 确认登录

`File` → `Options` → `Accounts`。看到你的头像和用户名就是好了，不用再登。

没登录的话：`Sign in to GitHub.com` → 浏览器弹窗 → `Authorize desktop` → 回来。

### 步骤 1 · 建仓库

`File` → `New repository…`，四个必填项：

| 字段 | 怎么填 |
|---|---|
| **Name** | 英文、数字、连字符，如 `my-first-repo`。**不能中文、不能空格** |
| **Description** | 一句话，可留空 |
| **Local path** | 存哪。建议 `D:\GitHub`（软件都放 D 盘） |
| **Initialize with README** | ✅ **必须勾**，否则是空文件夹，后面容易懵 |

`Git ignore`、`License` 首次都选 `None`。点 `Create repository`。

**建成后磁盘上是什么**：

```
D:\GitHub\my-first-repo\
├── .git\          ← 隐藏文件夹，存所有历史，别删别手改
└── README.md      ← 唯一可见的文件
```

### 步骤 2 · 传上网

窗口上方出现蓝色 **`Publish repository`**，点它：

- **Keep this code private**：勾上=私有（只有你能看），不勾=公开（全网可搜）
- 点 `Publish repository`，几秒完成

**记住这个陷阱：第一次上传叫 Publish，以后每次叫 Push origin。同一个动作两个名字。**

### 步骤 3 · 完成闭环

回到网页刷新你的仓库页，能看到 README 内容 = 通了。

---

## 4 日常循环（以后每次都是这四步）

```
① 在文件夹里改文件
② 切回 Desktop，Changes 列出改动
③ Summary 写一句 → Commit to main
④ Push origin
```

**写 Summary 的规矩**：写"做了什么"，不写"改了一下"。
- ✅ `加了期末复习清单第一版`
- ❌ `更新`

好摘要的价值在三个月后：`History` 里一眼能找到"哪天改了哪件事"。

### 撤销的三种情况

| 场景 | 怎么做 |
|---|---|
| 刚 Commit 完才发现漏了东西 | 点 `Undo`，改完重新提交 |
| Commit 了、还没 Push，想改说明文字 | 勾 `Amend last commit` 后重填 |
| 想退回到某次历史版本 | `History` → 右键那条 → `Revert changes in commit` |
| 想丢掉还没提交的改动 | ⚠️ `Discard changes` 会永久删除，慎用 |

---

## 5 拿别人的项目（三种情况，走法完全不同）

### 情况 A · 想要能直接用的软件/工具

去仓库**右侧 `Releases`**，下载带 `.exe` / `.zip` 的最新版。

❌ **不要**点绿色 `Code → Download ZIP` —— 那是源码，下下来没编译，你打不开。

判断"这个 Release 是给 Windows 的"：文件名里带 `win`、`windows`、`x64`、`.exe`、`.msi`。

### 情况 B · 想改成自己的东西

1. 网页上点 **`Fork`** —— 复制一份到你账号下（`Karl1003/原仓库名`）
2. Desktop → `File` → `Clone repository…` → 选你 fork 的那份
3. 改完 Push，改动只在你自己的副本里，不影响原作者

### 情况 C · 想装进某个软件（Obsidian / VS Code 插件）

**不要在 GitHub 里手动下载安装。** 正确顺序：

1. 先在那软件自己的插件市场里搜名字装（Obsidian：设置 → 第三方插件 → 浏览）
2. 市场打不开时才手动装

**Obsidian 手动装插件**（因为 `raw.githubusercontent.com` 在你这里不通，这个方法会用得上）：

1. 找到插件的 GitHub 仓库 → `Releases` → 下载最新版
2. 解压出 `main.js`、`manifest.json`、`styles.css`（有的没有第三个）
3. 放进：`你的库文件夹\.obsidian\plugins\插件ID\`（没有文件夹就新建）
4. Obsidian 里关掉再开，设置 → 第三方插件 → 刷新 → 启用

### 克隆到本地的两个入口

- 有网址：`File → Clone repository…` → `URL` 标签 → 粘贴（支持只写 `用户名/仓库名`）
- 在浏览网页：页面上绿色 `Code` 按钮里有 `Open with GitHub Desktop`

### 怎么判断一个项目值不值得用

| 看什么 | 判断 |
|---|---|
| **Stars 数** | >1000 可靠，<100 谨慎 |
| **最近提交时间** | 超过半年没动，多半弃坑 |
| **README** | 有截图、有用法、有依赖说明 = 作者认真 |
| **Issues** | 有人提问且有人回 = 作者还在管 |
| **License** | 有明确许可才敢用；无 License 默认保留所有权利 |

---

## 6 发表自己的东西

### 6.1 一个仓库该有什么

```
项目名\
├── README.md          ← 门面，必须写
├── LICENSE            ← 许可，公开就该有
├── .gitignore         ← 排除不该传的文件
└── 你真正的内容
```

### 6.2 README 骨架（直接照抄改）

```markdown
# 项目名

一句话说清这是什么、给谁用。

## 它解决什么问题
两三条，讲痛点，别讲愿景。

## 怎么用
1. 第一步
2. 第二步

## 环境要求
Windows 10+ / Python 3.11 / Node 18

## 目录说明
- `源/` 内容源文件
- `工具/` 脚本

## 许可
MIT
```

**判断 README 合不合格**：找个没听过这项目的人读一遍，他能说清"这是什么、怎么跑"就算合格。

### 6.3 .gitignore 该排什么

至少排掉这些（新建时选 `Node` 或 `Python` 模板会自动带上大半）：

```
node_modules/
__pycache__/
*.pyc
.venv/
dist/
build/
*.log
.DS_Store
Thumbs.db
```

**为什么重要**：`node_modules` 动辄几万个文件、几百 MB，传上去会把仓库拖死，而且别人 `npm install` 就能重建。

### 6.4 硬限制（超过就推不上去）

| 限制 | 数值 |
|---|---|
| 单个文件 | 超过 50MB 警告，**超过 100MB 直接拒收** |
| 单次推送 | 建议 2GB 以内 |
| 私有仓库 | 同样受单文件 100MB 限制 |

大文件要传，得用 Git LFS（Desktop 支持，但配置麻烦）—— 对你目前的用途，**别传大文件**是更省事的选择。

### 6.5 发 Release（让别人能直接下载）

网页仓库页 → 右侧 `Releases` → `Draft a new release`：

1. **Tag**：填版本号，如 `v1.0.0`（点 `Create new tag`）
2. **Title**：`v1.0.0 首个可用版本`
3. **说明**：这次有什么、修了什么
4. **附件**：把打包好的 `.zip` 拖进去
5. `Publish release`

### 6.6 License 怎么选

| 许可 | 别人能做什么 | 适合 |
|---|---|---|
| **MIT** | 随便用、随便改、可商用，只需保留版权声明 | 想让别人随便用（推荐） |
| **Apache-2.0** | 同 MIT，另加专利条款 | 稍正式的项目 |
| **GPL-3.0** | 可用可改，但衍生作品也必须开源 | 不想被闭源拿去卖 |
| 不写 | 默认保留所有权利，别人**不能**合法使用 | 只想公开看，不想被用 |

### 6.7 隐私红线（针对本项目）

`E:\高中系统工程` 里有：决策台账、工程现状、含个人信息的数据文件、34GB 材料库。

**公开前必须做**：

1. 不要在现有大仓库上点 `Publish` —— 很容易连带私人文件一起上去
2. 新建一个干净仓库，**只放能公开的部分**（如工具箱代码、通用脚本）
3. 推送前在 `Changes` 里**逐个文件确认**，别用"全选提交"
4. 传过一次的东西，即使后来删了，仍留在历史记录里 —— 所以第一次就要干净

---

## 7 网页打不开时的应急方案

### 7.1 下载加速（唯一存活通道）

在**任意** GitHub 链接前面加 `https://gh-proxy.org/`：

```
原链接：
https://github.com/用户名/仓库名/archive/refs/heads/main.zip

加速后：
https://gh-proxy.org/https://github.com/用户名/仓库名/archive/refs/heads/main.zip
```

Release 文件同理：

```
https://gh-proxy.org/https://github.com/用户名/仓库名/releases/download/v1.0.0/文件名.zip
```

`raw` 文件也走这个前缀：

```
https://gh-proxy.org/https://raw.githubusercontent.com/用户名/仓库名/main/文件.txt
```

### 7.2 不要做的事

- ❌ 不要用镜像站打开的**网页版** GitHub（域名换来换去、可能夹带广告、登录有风险）
- ❌ 不要在镜像站输入 GitHub 账号密码
- ❌ 不要装来路不明的"GitHub 加速器"安装包

镜像只当**下载通道**用，登录和浏览永远在 `github.com` 本体。

### 7.3 克隆不需要开网页

`File → Clone repository… → URL`，直接输 `用户名/仓库名`，走的是 git 通道，比网页稳。

---

## 8 搜索技巧

### 8.1 第一原则：用英文关键词

GitHub 上中文项目少，中文搜基本搜不到好东西。

| 你想要 | 搜什么 |
|---|---|
| B 站视频下载 | `bilibili download` |
| 图片去背景 | `remove background` |
| Markdown 转 Word | `markdown to docx` |
| PDF 处理 | `pdf tools` |

### 8.2 高级语法（在搜索框里直接拼）

| 语法 | 含义 | 例子 |
|---|---|---|
| `stars:>1000` | 星标数下限 | `bilibili stars:>1000` |
| `language:python` | 只要某语言 | `pdf language:python` |
| `topic:xxx` | 按主题标签 | `topic:markdown-editor` |
| `in:name` | 只在仓库名里搜 | `in:name obsidian` |
| `in:readme` | 只在说明里搜 | `in:readme "批量重命名"` |
| `in:description` | 只在简介里搜 | `in:description 字幕` |
| `pushed:>2025-06-01` | 最近还有更新 | `pushed:>2025-06-01` |
| `license:mit` | 指定许可 | `license:mit` |
| `user:Karl1003` | 某个人的仓库 | `user:Karl1003` |

可叠加：`bilibili download stars:>2000 language:python pushed:>2025-01-01`

### 8.3 找"合集/清单"类项目

搜 `awesome 主题`，这类仓库专门收集某领域的好东西：

```
awesome obsidian
awesome selfhosted
awesome python
```

### 8.4 排序与筛选

搜索结果页右上 `Sort by`：`Best match`（默认）/ `Most stars` / `Recently updated`。

**找能用的工具就按 Most stars 排**，然后看前 5 个的最近提交时间。

---

## 9 十个坑（按踩中概率排）

1. **只 Commit 没 Push** —— 网页上什么都没有。现象：以为传了，实际没传。
2. **第一次上传叫 Publish 不是 Push** —— 按钮换了名字，人以为功能没了。
3. **`Discard changes` 当成"收起"** —— 它真的删除修改，没有回收站。
4. **仓库名写中文/空格** —— 直接建不成功，或者后续路径全是转义麻烦。
5. **把 `node_modules` 传上去** —— 几万个文件，推半小时推不完。
6. **在文件夹里手动删 `.git`** —— 所有历史记录一次性消失，且无法恢复。
7. **同一个文件在两台机器同时改** —— 会出现冲突（conflict），需要人工选保留哪边。现阶段：一次只在一台机器上改。
8. **公开仓库后才想起里面有私人文件** —— 历史记录里删不掉，只能重建仓库。
9. **用镜像站网页登录账号** —— 凭据可能被截。登录只在 github.com。
10. **看到 100MB 限制才发现要传大文件** —— 提前用 `.gitignore` 排掉。

---

## 10 命令速查（Desktop 出问题时备用）

Desktop 图形界面背后的动作，命令行等价（在文件夹里打开 PowerShell）：

```powershell
git status                 # 看当前改动
git add .                  # 把全部改动加入暂存（等价于 Desktop 里勾选文件）
git commit -m "说明文字"    # 提交（等价于 Commit to main）
git push                   # 推送（等价于 Push origin）
git pull                   # 拉取（等价于 Pull origin）
git log --oneline -10      # 看最近 10 条历史
git clone <仓库地址>        # 克隆
```

**什么时候用**：Desktop 卡住、报错看不懂、或者要把某个操作写进脚本时。日常不用。

---

## 11 一页速记

```
建仓库 → New repository（勾 README，路径 D:\GitHub）
传上网 → Publish repository（首次）/ Push origin（以后）
改东西 → Changes 看 → Summary 写 → Commit → Push
下别人 → Releases（要软件）/ Code ZIP（要源码）/ Fork+Clone（要改）
加速   → 链接前加 https://gh-proxy.org/
搜索   → 英文关键词 + stars:>1000 + Sort by Most stars
别做   → Discard changes、传 node_modules、镜像站登录、公开含隐私的仓库
```
