# Hugging Face 入门

> 实测日期：2026-12-11 · 本机 Windows / Python 3.13.16
> 结论只写实测过的，估算的地方会标"估算"。

---

## 1 一句话：它是 AI 模型界的 GitHub

| | GitHub | Hugging Face |
|---|---|---|
| 放什么 | 代码 | **模型权重、数据集、AI 应用** |
| 谁在用 | 程序员 | AI 开发者、研究者、普通用户 |
| 免费吗 | 公开仓库免费 | 公开模型/数据集免费托管 |
| 组织方式 | 仓库（repository） | 同样是仓库，**底层就是 git** |
| 网址 | github.com | huggingface.co（你的网络打不开，见第 3 节） |

所以你会 GitHub，Hugging Face 的操作逻辑**大半是同一套**：建仓库、提交、拉取、看文件列表、看 README（它叫 model card）。差别只在"里面装的东西"从代码变成模型。

---

## 2 四个板块，各是干什么的

### 2.1 Models（模型）

网址：`huggingface.co/models`

首页写明托管 **200 万以上**的模型，覆盖文本生成、图像生成、语音识别、视频生成、翻译、分类等几乎所有任务。

**每个模型页有三块有用信息**：

| 区域 | 看什么 |
|---|---|
| **Model card**（模型卡） | 用途、训练数据、能做什么不能做什么、**许可** |
| **Files and versions** | 文件列表，看清有哪些 `.safetensors` / `.gguf`，多大 |
| **Use this model** | 调用的示例代码 |

**关键提醒**：模型卡的 **License** 各不相同，有的禁止商用。**别只看能不能下，先看许可允许什么。**

### 2.2 Datasets（数据集）

`huggingface.co/datasets`

训练/微调模型用的语料。自带一个在网页里直接翻样本的查看器（Dataset Viewer），**不用下载就能先看内容是什么样**。

对你目前的用途：主要是"找资料"时会碰到，比如公开的中文语料、题库、标注数据。

### 2.3 Spaces（在线应用）

`huggingface.co/spaces`

别人做好的 AI 小应用，**打开网页就能用**，不用装任何东西。这是最适合你的一栏。

常见类型：图片去背景、图片放大、文字转语音、图片生成、PDF 转文字、抠图。

**怎么挑一个能用的**：

| 状态标签 | 含义 | 怎么办 |
|---|---|---|
| **Running** | 正常 | 直接用 |
| **Building** | 正在启动 | 等一分钟刷新 |
| **Sleeping** | 没人用休眠了 | 点开会唤醒，等一下 |
| **Paused** | 作者关了 | 换一个 |
| **Runtime error** | 坏了 | 换一个 |

再叠加两个判断：**Likes 数**（多=确实好用）、**Last updated**（近期更新=还没烂）。

> ⚠️ 你的网络目前打不开 `huggingface.co`，所以 Spaces 直接访问不了。要走第 3 节的办法。

### 2.4 开源库（Transformers 等）

`transformers`、`diffusers`、`datasets`、`tokenizers` —— 是 Python 库，让开发者用几行代码调模型。

**你现在不用碰这一层**。等你真要写脚本自动处理东西时再学。

---

## 3 你的网络情况（实测，这是最关键的一节）

| 地址 | 实测 |
|---|---|
| `huggingface.co` | ❌ 超时，打不开 |
| `cdn-lfs.huggingface.co`（模型文件 CDN） | ❌ 超时 |
| **`hf-mirror.com`**（国内镜像） | ✅ **通**，实测能下文件（665 字节 / 1.6 秒） |

**结论：Hugging Face 官方站在你这里不通，但国内镜像 `hf-mirror.com` 能用。**

### 用法一 · 只想下一个文件（最简单）

把官网链接里的 `huggingface.co` 换成 `hf-mirror.com`，后面加 `?download=true`：

```
官网：
https://huggingface.co/gpt2/resolve/main/config.json

换成：
https://hf-mirror.com/gpt2/resolve/main/config.json?download=true
```

粘到浏览器地址栏就能下。**单个文件、小文件走这条。**

### 用法二 · 下整个模型（正式做法）

模型通常是十几个文件的文件夹，得用命令行工具。

**第一步 · 装工具**（一次性）

```powershell
pip install -U huggingface_hub -i https://pypi.tuna.tsinghua.edu.cn/simple
```

你机器上还没有这个包，需要装。走清华源，比官方源快。

**第二步 · 指向镜像**（每次开新窗口都要设）

```powershell
$env:HF_ENDPOINT = "https://hf-mirror.com"
```

**第三步 · 下载**

```powershell
hf download 用户名/仓库名 --local-dir D:\AI\models\模型名
```

例：

```powershell
hf download Qwen/Qwen2.5-1.5B-Instruct --local-dir D:\AI\models\qwen1.5b
```

> 新版工具命令叫 `hf`，旧版叫 `huggingface-cli`，两个都还能用。装完不确定用哪个，输 `hf --help` 试，报错就用 `huggingface-cli --help`。
>
> 支持断点续传：网络断了重跑同一条命令，会接着下。

### ⚠️ 镜像的安全边界

`hf-mirror.com` 是**第三方运营**的公益镜像，不是官方。

- ✅ 可以：下载公开模型、公开数据集
- ❌ 不要：在上面**登录账号、输入 token、上传东西**

需要登录或上传时，必须回官方站（那你得先解决网络）。

---

## 4 三种用法，按你的实际需求选

### 用法 A · 白嫖在线 AI 能力（不需要下载、不需要好电脑）

目标：用 Spaces 里的应用处理图片、语音、文字。

障碍：huggingface.co 打不开。

可行路径（按省事程度排）：

1. **先用国内替代**：很多同类功能国内直接能用（图片去背景、放大、转文字，国内工具不少）
2. **需要特定 Space 时**：用能开官方站的方式访问（网络层面的问题，不在本文范围）
3. **实在要离线用**：走用法 B 下载模型本地跑

### 用法 B · 下载模型到自己电脑跑

**先算清你机器能跑多大。** 你的机器是 8GB 内存（估算基线），这是硬瓶颈：

| 模型规模 | 量化后文件大小 | 8GB 内存能跑吗 |
|---|---|---|
| 0.5B ~ 1.5B | 0.3 ~ 1 GB | ✅ 流畅 |
| 3B ~ 4B | 2 ~ 2.5 GB | ✅ 可行，速度一般 |
| 7B ~ 8B | 4 ~ 5 GB | ⚠️ 很勉强，会疯狂读写硬盘，卡 |
| 13B 以上 | 8 GB+ | ❌ 跑不动 |

（上表是经验估算，非实测。实际还受 CPU 和显存影响。）

**所以：8GB 内存的现实选择是 1.5B ~ 3B 的量化模型（.gguf 格式）**，别一上来就下 7B，下完发现跑不动，白等两小时。

**跑模型需要推理程序**，最省事的是 `llama.cpp`（GitHub 上有现成 Windows 免安装包，走 Releases 下载，和手册第 5 节同一个套路）。

### 用法 C · 上传自己的东西

和 GitHub 一模一样：建仓库 → 传文件 → 写 model card（等于 README）。

对你目前的用途：**暂时用不上**。等你有自己的数据集或微调模型再说。

---

## 5 和 GitHub 的技术关系（一句话说清）

**Hugging Face 的每个模型仓库，本身就是一个 git 仓库。**

所以：

- 你可以用 `git clone https://huggingface.co/用户名/模型名` 拉下来
- 大文件走的是它自己的 LFS 系统，不是普通 git
- 你在 GitHub Desktop 学到的那套"仓库/提交/推送"，在这里概念完全通用

**差别只在内容**：GitHub 存 KB 级代码，Hugging Face 存 GB 级权重。

---

## 6 别踩的坑

| 坑 | 后果 | 怎么避 |
|---|---|---|
| 不看 License 就商用 | 侵权 | 每个模型卡都有 License 栏，先看 |
| 一上来下 7B/13B | 几小时下载 + 跑不动 | 先按内存表算，从 1.5B 试 |
| 在镜像站登录/输 token | 凭据泄露 | 镜像只下载，登录只在官方站 |
| 磁盘空间没算 | 下到一半失败 | 一个 7B 量化模型 4-5GB，留足 2 倍空间 |
| 以为 Spaces 能无限免费用 | 排队、限流、被关 | Spaces 是别人免费提供的，随时可能停 |
| 下了 `.safetensors` 直接用 | 打不开 | `.gguf` 给 llama.cpp 用；`.safetensors` 给 Transformers/diffusers 用，两套不通用 |

---

## 7 一页速记

```
它是什么   AI 模型界的 GitHub，放模型/数据集/在线应用
四个板块   Models（模型）Datasets（数据）Spaces（在线应用）库（给程序员）
你的网络   huggingface.co ❌    hf-mirror.com ✅
下单个文件 hf-mirror.com/仓库/resolve/main/文件名?download=true
下整个模型 pip install huggingface_hub → $env:HF_ENDPOINT="https://hf-mirror.com" → hf download 仓库 --local-dir 路径
8GB 内存   1.5B~3B 量化模型能跑，7B 很勉强，13B 别想
安全红线   镜像只下载，登录/上传只在官方站
```
