#!/usr/bin/env python3
# 生成中文资源导航索引：把散落的技能、开源项目、数据库、任务路由收成一份 JSON，供任何模型/HTML 共用。
# 运行：python 本地AGENTS/工具/生成中文资源导航.py
import json, os, re, datetime

ROOT = r'E:\高中系统工程'
SKILL_MD = os.path.join(ROOT, '本地AGENTS', '能力总目录.md')
OSS_MD = os.path.join(ROOT, '学业工作台', '盘点', '开源项目借鉴清单-20261227.md')
OUT = os.path.join(ROOT, '本地AGENTS', '中文资源导航索引.json')
SKILL_INDEX = os.path.join(ROOT, '数据收集', '技能库', '技能索引.json')
NAV_HTML = os.path.join(ROOT, '项目空间', '00-总装', '守中致通-工程全景与资源导航.html')

def read(p):
    with open(p, 'r', encoding='utf-8-sig') as f:
        return f.read()

def parse_skills():
    txt = read(SKILL_MD)
    block = txt.split('## 项目技能', 1)[1].split('\n## ', 1)[0]
    out = []
    for line in block.splitlines():
        if not line.startswith('|') or line.startswith('| ---') or '中文名' in line:
            continue
        cells = [c.strip() for c in line.strip().strip('|').split('|')]
        if len(cells) < 4:
            continue
        name, sid, alias, purpose = cells[0], cells[1].strip('`'), cells[2], cells[3]
        if not sid:
            continue
        out.append({
            'type': 'project-skill', 'name': name, 'id': sid,
            'aliases': [a.strip() for a in re.split(r'[、,，]', alias) if a.strip()],
            'desc': purpose,
            'path': f'本地AGENTS/.skills/{sid}/SKILL.md',
            'call': f'先读 本地AGENTS/.skills/{sid}/SKILL.md'
        })
    return out

def clean_md(s):
    s = re.sub(r'\*\*(.*?)\*\*', r'\1', s)
    s = re.sub(r'`(.*?)`', r'\1', s)
    return s.strip()

def parse_oss():
    txt = read(OSS_MD)
    out, section, h3 = [], '', ''
    for line in txt.splitlines():
        m = re.match(r'^##\s+(.*)', line)
        if m:
            section = clean_md(m.group(1)); h3 = ''
        m = re.match(r'^###\s+(.*)', line)
        if m:
            h3 = clean_md(m.group(1))
        if not line.strip().startswith('|') and not line.strip().startswith('- ['):
            continue
        head = f'{section} · {h3}' if h3 else section
        # 表格行：第一格是 markdown 链接
        if line.strip().startswith('|'):
            cells = [c.strip() for c in line.strip().strip('|').split('|')]
            if len(cells) < 2:
                continue
            lm = re.match(r'^\[([^\]]+)\]\(([^)]+)\)', cells[0])
            if not lm:
                continue
            name, url = lm.group(1), lm.group(2)
            rest = [clean_md(c) for c in cells[1:]]
            stars = ''
            for c in rest:
                sm = re.search(r'(\d[\d,]*)\s*★', c)
                if sm:
                    stars = sm.group(1) + '★'
                    break
            license_txt = ''
            for c in reversed(rest):
                if re.search(r'(MIT|Apache|GPL|AGPL|CC BY|ODbL|BSD|ISC|MPL|LGPL|未核|待核|无 LICENSE|自定义|社区许可|source-available)', c, re.I):
                    license_txt = re.sub(r'^\d[\d,]*★[；;·\s]*', '', c)
                    break
            desc_parts = [c for c in rest if c and c != stars and c != license_txt]
            desc = ' · '.join(desc_parts)
            out.append({
                'type': 'open-source', 'name': name, 'url': url, 'section': head,
                'stars': stars or '—', 'license': license_txt or '见清单',
                'desc': desc[:420], 'rawCells': rest,
                'path': '学业工作台/盘点/开源项目借鉴清单-20261227.md',
                'call': '先核 LICENSE 原文件；按开源借鉴卡记录 L1—L5 与改造边界'
            })
        elif line.strip().startswith('- ['):
            bm = re.match(r'^- \[([^\]]+)\]\(([^)]+)\)[：:]\s*(.*)', line.strip())
            if not bm:
                continue
            name, url, rest = bm.group(1), bm.group(2), clean_md(bm.group(3))
            lm = re.search(r'([^，。；]+)', rest)
            out.append({
                'type': 'open-source', 'name': name, 'url': url, 'section': head,
                'stars': '—', 'license': '见清单 / 只作对照', 'desc': rest[:420],
                'rawCells': [rest], 'path': '学业工作台/盘点/开源项目借鉴清单-20261227.md',
                'call': '只作对照，不并入代码；详见清单'
            })
    # 按名称去重（保留首次）
    seen, uniq = set(), []
    for x in out:
        k = x['url']
        if k in seen:
            continue
        seen.add(k); uniq.append(x)
    return uniq

def parse_platform_skills():
    if not os.path.exists(SKILL_INDEX):
        return []
    try:
        arr = json.loads(read(SKILL_INDEX))
    except Exception:
        return []
    out = []
    for x in arr:
        if not isinstance(x, dict):
            continue
        name = x.get('display') or x.get('name') or ''
        if not name:
            continue
        rel = str(x.get('path', ''))
        out.append({
            'type': 'platform-skill', 'name': str(name), 'id': str(x.get('name', '')),
            'platform': str(x.get('platform', '')), 'sub': str(x.get('sub', '')),
            'desc': str(x.get('desc', ''))[:420],
            'path': '数据收集/技能库/' + rel,
            'call': '读 ' + ('数据收集/技能库/' + rel)
        })
    return out

def parse_projects():
    out = []
    for pid in ['P-000', 'P-100', 'P-200', 'P-300', 'P-400']:
        p = os.path.join(ROOT, '学业工作台', '盘点', '项目体系', '状态', f'{pid}.json')
        if not os.path.exists(p):
            continue
        j = json.loads(read(p))
        out.append({'id': pid, 'status': j.get('status', ''), 'updatedBy': j.get('updatedBy', ''),
                    'nextAction': str(j.get('nextAction', ''))[:260],
                    'lastReceipt': j.get('lastReceipt', '')})
    return out

TASK_ROUTES = [
    {'id': 'overview', 'intent': '看看工程现在怎么样、系统全貌、有哪些东西', 'aliases': ['工程现状', '全貌', '总览', '现在到哪', '全景', '进度', '体系架构'],
     'paths': ['本地AGENTS/工程现状.md', '本地AGENTS/上下文入口.md', '项目空间/00-总装/守中致通-工程全景与资源导航.html'],
     'skills': ['gaozhong-system-workbench'], 'call': '先读 工程现状.md + 上下文入口.md；要图和表看全景 HTML（本文件）'},
    {'id': 'relay', 'intent': '接力、继续推进项目、看项目状态', 'aliases': ['接力', '项目状态', '下一棒', '总装', '调度', '回执', '开窗'],
     'paths': ['学业工作台/盘点/项目体系/接力入口/总装.md', '学业工作台/盘点/项目体系/项目总表.json'],
     'skills': ['gaozhong-system-workbench'], 'call': '只读 接力入口/总装.md；改状态后跑 node 盘点/项目体系/relay-dispatch.mjs --check'},
    {'id': 'ui', 'intent': '改守中致通界面、修排版、做面板/布局/主题/动效', 'aliases': ['界面', '排版', '布局', '面板', '样式', '主题', '动效', '按钮', '字体', '可读性'],
     'paths': ['学业工作台/应用/src', '学业工作台/应用/styles', '项目空间/00-总装/守中致通-界面硬性范围-v1.md'],
     'skills': ['workbench-layout', 'workbench-usability', 'workbench-fx', 'principle-practicality', 'principle-integration'],
     'call': '先读 守中致通-界面硬性范围-v1.md 与对应 workbench-* Skill；改完在 应用 下跑 check-all.ps1'},
    {'id': 'bug', 'intent': '修 bug、构建失败、排障、跑全量检查', 'aliases': ['bug', '报错', '坏了', '修一下', '构建', '检查', '测试', '回归', '白屏'],
     'paths': ['学业工作台/应用/scripts', '本地AGENTS/避坑清单.md'],
     'skills': ['gaozhong-system-workbench', 'dev-quality-kit', 'engineering-playbook'],
     'call': '读 避坑清单.md；在 学业工作台/应用 下跑 pwsh scripts/check-all.ps1；修后跑 verify-learning-loop.mjs'},
    {'id': 'content', 'intent': '整理知识卡、板块、专题、题库、考法内容', 'aliases': ['知识卡', '卡片', '板块', '专题', '内容', '题库', '考点', '概念卡'],
     'paths': ['学业工作台/content', '学业工作台/料'],
     'skills': ['workbench-content', 'workbench-bridge', 'topic-build', 'textbook-symbols'],
     'call': '改 content/ 后跑 学业工作台/content/scripts/validate-content.mjs 与 check-topics.mjs；不改数据收集只读历史'},
    {'id': 'findskill', 'intent': '找技能、找工具、找插件、找工作流，不知道该用哪个', 'aliases': ['技能', '找技能', '有什么能力', '工具', '插件', '工作流', '怎么调用', '能力目录'],
     'paths': ['本地AGENTS/能力总目录.md', '本地AGENTS/中文资源导航索引.json'],
     'skills': ['platform-skill-router', 'platform-library-lookup', 'workflow-automation'],
     'call': 'python 本地AGENTS/工具/中文资源路由.py 搜 "<你的原话>"；或 catalog.py search "<中文/英文>"'},
    {'id': 'oss', 'intent': '找开源项目、借鉴别人的思路/代码/数据', 'aliases': ['开源', '借鉴', '参考项目', '抄作业', 'GitHub', '找轮子', '外部项目', '源码'],
     'paths': ['学业工作台/盘点/开源项目借鉴清单-20261227.md', '项目空间/00-总装/开源资源雷达-首批.md', '数据收集/开源与逆向资源库'],
     'skills': ['lab-source-scout', 'resource-preset', 'platform-workbench-blueprint'],
     'call': '按 6 维关键词搜：项目名/能力/目的/对象/场景/同义词(中英)；核 LICENSE 后按 L1—L5 记借鉴卡'},
    {'id': 'papers', 'intent': '找试卷、真题、教材、教辅、外部资料', 'aliases': ['试卷', '真题', '题库', '教材', '教辅', '课本', '高中资料', '找资料'],
     'paths': ['数据收集/题库与真题', '学业工作台/料', '学业工作台/content/quiz', '数据收集/学科知识采集'],
     'skills': ['textbook-figures', 'textbook-symbols', 'academic-terms'],
     'call': '先查 数据收集 与 content/manifest.json；网上搜集任务可交马维斯，回交后验收清洗去重入索引'},
    {'id': 'lab', 'intent': '做实验、看实验目录/3D 实验室/模型演示', 'aliases': ['实验', '实验室', '3D', '模型', '演示', '物理实验', '化学实验', '生物实验'],
     'paths': ['学业工作台/应用/zones/lab/实验索引.html', '学业工作台/应用/zones/lab/三科实验室-3D样板.html', '学业工作台/应用/zones/lab/模型演示.html'],
     'skills': ['lab-automation', 'lab-experiment-design', 'lab-v3-workflow'],
     'call': '从 巧传成范 → 实验目录与交互台 进；实验索引可按册/章/节查 103 个实验'},
    {'id': 'study', 'intent': '学习方法、备考、错题、课堂复述、学习补录', 'aliases': ['学习', '备考', '复习', '错题', '复述', '默写', '速记', '补录', '考试'],
     'paths': ['回执/P-200/20261229-课堂复述纠错接力卡-草案v0.1.md', '学业工作台/应用/data/stage-pack.js', 'D:/Data/ShouzhongZhitong/learning/retell'],
     'skills': ['study-backfill', 'project-memory-keeper'],
     'call': '课后说「课堂复述｜科目｜课题」；只有用户明确说保存/留痕才写 D 盘；零散错题用 study-backfill 入台账'},
    {'id': 'law', 'intent': '立法、修法、制度设计、法治审查、开工自检', 'aliases': ['立法', '法条', '规则', '制度', '合规', '审查', '宪法', '法治'],
     'paths': ['学业工作台/法', '本地AGENTS/.skills/legislation-drafting/SKILL.md'],
     'skills': ['legislation-drafting', 'gongkai-hexian'],
     'call': '读 法/ 与对应 Skill；开工前跑 学业工作台/法/执行器/合宪自检.mjs；法条须真实案例驱动'},
    {'id': 'prompt', 'intent': '写提示词、派单、外包给别的模型或平台', 'aliases': ['提示词', 'prompt', '派单', '外包', '外援', '给模型', '任务书'],
     'paths': ['本地AGENTS/.skills/prompt-engineering/SKILL.md', '本地AGENTS/.skills/waibao-dispatch/SKILL.md'],
     'skills': ['prompt-engineering', 'waibao-dispatch', 'platform-skill-craft'],
     'call': '先读 prompt-engineering 与 waibao-dispatch；一行一任务、先给总入口再给任务卡；本地文件任务不外派云端纯对话'},
    {'id': 'skillcreate', 'intent': '写新 Skill、改 Skill、打包/校验技能', 'aliases': ['写技能', 'Skill', '技能规范', '打包技能', '技能校验'],
     'paths': ['本地AGENTS/.skills', '回执/P-400/skills'],
     'skills': ['platform-skill-craft', 'skill-packager', 'workflow-automation'],
     'call': '草案放 回执/<项目号>/skills/<name>/SKILL.md；验收后合入 .skills，登记能力总目录并跑 skill-packager --validate'},
    {'id': 'docs', 'intent': '做 HTML 页面、Word/Excel/PPT/PDF 文档', 'aliases': ['HTML', '网页', '文档', 'Word', 'Excel', '表格', 'PPT', '幻灯片', 'PDF', '海报'],
     'paths': ['学业工作台/应用', '项目空间/00-总装'],
     'skills': ['html', 'word', 'excel', 'ppt', 'pdf'],
     'call': '按产物类型读对应技能：HTML 单文件自包含；未明确要求不发布线上；产物放项目目录，不放 C 盘会话目录'},
    {'id': 'files', 'intent': '整理文件、清理旧件、归档、接手项目', 'aliases': ['整理', '清理', '归档', '文件名', '目录', '接手', '交接', '乱'],
     'paths': ['资源导航-中文总入口.md', '本地AGENTS/中文资源导航索引.json', '项目空间/00-总装/守中致通-文件名称事典-v0.1.csv'],
     'skills': ['workspace-upkeep', 'platform-resource-archivist', 'project-memory-keeper'],
     'call': '先查引用再归档/删除；英文稳定 ID 不改名，加中文别名进索引；新文件用中文可读名'},
    {'id': 'platform', 'intent': '查其他平台收集的资料、技能、工作台、实现原理', 'aliases': ['平台资源', '豆包', '搭子', '千问', 'Qoder', 'Trae', 'WorkBuddy', '小浣熊', '资料库'],
     'paths': ['数据收集/平台资源库', '数据收集/技能库/技能索引.json', '学业工作台/盘点/外部资料/小浣熊教育版_全量资料包'],
     'skills': ['platform-library-lookup', 'platform-resource-archivist', 'platform-workbench-blueprint'],
     'call': '先搜 技能索引.json（984 条）与平台资源库（约 6.8 万文件）；版权注明仅内部参照，不进发布包'},
    {'id': 'external', 'intent': '网上查资料、外部情报、开源雷达跟踪', 'aliases': ['搜索', '网上查', '外部情报', '采集', '雷达', '抓取', '查资料'],
     'paths': ['数据收集/信息库存', '数据收集/开源与逆向资源库', '项目空间/00-总装/开源资源雷达-首批.md'],
     'skills': ['platform-library-lookup', 'lab-source-scout', 'platform-resource-archivist'],
     'call': '至少用 6 组词（是什么/干什么用/需要什么能力/对象/场景/同义词中英）分别搜；查来源与许可，写入索引'}
]

DATA_BANKS = [
    {'name': '平台资源库', 'path': '数据收集/平台资源库', 'count': '约 67,980 个文件 · 1.61 GB', 'desc': '豆包工作、百度搭子、千问、Qoder、Trae、WorkBuddy 等平台的安装包、运行时、技能、工作台、文档与实现原理。', 'tags': ['平台', '技能', '源码', '工作台']},
    {'name': '技能库（跨平台索引）', 'path': '数据收集/技能库/技能索引.json', 'count': '984 个技能索引 · 9 大目录', 'desc': '自研、千问、豆包、搭子、Qoder、Trae、WorkBuddy、小浣熊等技能索引；先用中文关键词搜索引，再读具体 SKILL.md。', 'tags': ['技能', '索引', '跨平台']},
    {'name': '题库与真题', 'path': '数据收集/题库与真题', 'count': '7,367 个文件 · 1.13 GB', 'desc': '高考真题、试卷、答案与题库原料；只读原料区，入 content 前需校验来源与许可。', 'tags': ['高考', '真题', '试卷', '题库']},
    {'name': '学科知识采集', 'path': '数据收集/学科知识采集', 'count': '11,030 个文件 · 13.9 GB', 'desc': '六科学科知识点、教材、图谱与采集原始资料，体量最大的知识原料区。', 'tags': ['学科', '知识', '采集', '教材']},
    {'name': '信息库存 · 原始资料 · 资料卡', 'path': '数据收集/信息库存；原始资料；资料卡', 'count': '约 2,594 文件 · 312 MB', 'desc': '外部文章、原始材料与资料卡；做资料检索和引用时优先从这里找依据。', 'tags': ['信息', '资料', '引用']},
    {'name': '全真实验室参考包', 'path': '数据收集/全真实验室参考包', 'count': '101 个文件 · 45 MB', 'desc': '实验室开源参考、器材/试剂/场景素材与方案。', 'tags': ['实验室', '实验', '开源']},
    {'name': '开源与逆向资源库', 'path': '数据收集/开源与逆向资源库', 'count': '16 份报告', 'desc': '开源候选清单、平台逆向拆解、技能描述路由审计、吸收落地记录。', 'tags': ['开源', '逆向', '候选']},
    {'name': '小浣熊教育版资料包（已消化）', 'path': '学业工作台/盘点/外部资料/小浣熊教育版_全量资料包', 'count': '3,530 文件 · 285 MB', 'desc': '知识点、资源中心、技能中心、模板包；已出消化总账（2470 知识点 / 2584 先修边 / 44 模板 / 584 习题 + 45 实验样板）。版权：仅内部参照，不进发布包。', 'tags': ['知识点', '模板', '外部资料', '小浣熊']},
    {'name': '单一内容源 content', 'path': '学业工作台/content', 'count': '1,947 卡 · 2,072 题 · 43 板块 · 20 专题', 'desc': '知识板块/卡片、术语 656、模型 88、方法 18、工具 21、专题 20、配图 214、资源 211、考试事实层（27 格式 / 396 辨析 / 68 知识表）。唯一内容源，改这里跑 validate-content。', 'tags': ['内容', '卡片', '题库', '专题']},
    {'name': '原料区 料', 'path': '学业工作台/料', 'count': '14 个子目录', 'desc': '教材资产、电子书域、试卷、题库、答题格式、考点辨析、知识表、可视化模型、外部资源、资源入口等只读原料。', 'tags': ['料', '教材', '试卷', '目录']},
    {'name': '思考与台账 / 项目体系', 'path': '学业工作台/盘点/项目体系', 'count': '50 项目 · 249 元素 · 46 对话槽位', 'desc': '项目总表、状态、调度、回执、提案、模板；「接力」只认接力入口。', 'tags': ['项目', '接力', '台账', '状态']}
]

def main():
    data = {
        'meta': {
            'title': '守中致通 · 工程全景与资源导航',
            'version': '6.1.0-M5D179',
            'updated': datetime.datetime.now().strftime('%Y-%m-%d %H:%M'),
            'root': ROOT,
            'entry': '资源导航-中文总入口.md'
        },
        'overview': {
            'tagline': '一个总装壳承载三台并列系统：解行相应（学习运行）· 巧传成范（工具执行）· 法依程式（治理演化）',
            'kpis': [
                {'label': '六科知识板块', 'value': '43', 'note': '六科全学段，先深化必修一/必修上'},
                {'label': '知识卡', 'value': '1,947', 'note': '活动 1,670 · 另册 261 · 未归类 16'},
                {'label': '真实题库', 'value': '2,072', 'note': '17 个按需分片 · 5 个来源'},
                {'label': '项目技能', 'value': '39', 'note': '统一能力总目录共 414 条'},
                {'label': '开源项目候选', 'value': '68+', 'note': '含许可/借用级别与来源地图'},
                {'label': '闸门', 'value': '28', 'note': 'TrackedOnly 24/24 PASS（4 项需本地料环境）'}
            ],
            'systems': [
                {'name': '解行相应', 'key': '学', 'desc': '学习运行：总览·今天、学情·周报、六科目录、知识卡、真实题库、备考模式、课堂复述。', 'facts': ['43 板块 · 1,947 卡', '2,072 题 · 17 分片', '课堂复述 v0.1 通过']},
                {'name': '巧传成范', 'key': '用', 'desc': '工具执行：21 个工具/子台、实验目录 103 卡、三科 3D 样板、实验索引（按册/章/节）、模型 0D/2D/3D。', 'facts': ['21 工具 · 103 实验', '实验索引 + 3D 样板', '全真实验室三科分区']},
                {'name': '法依程式', 'key': '依', 'desc': '治理演化：宪法 L0 + 7 部下位法、28 项闸门、内容工厂、系统工程声明闸门、人的系统与录入器。', 'facts': ['28 项闸门', 'P-404 已落产品', 'P-400 人的系统已拍板']}
            ]
        },
        'taskRoutes': TASK_ROUTES,
        'skills': parse_skills(),
        'platformSkills': parse_platform_skills(),
        'openSource': parse_oss(),
        'dataBanks': DATA_BANKS,
        'projects': parse_projects(),
    }
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    # 同步刷新全景 HTML 的内嵌索引（只替换 const NAV_DATA 那一行，HTML 模板不动）
    if os.path.exists(NAV_HTML):
        html = read(NAV_HTML)
        lines = html.splitlines()
        js = 'const NAV_DATA = ' + json.dumps(data, ensure_ascii=False).replace('</', '<\\/') + ';'
        for i, line in enumerate(lines):
            if line.startswith('const NAV_DATA = '):
                lines[i] = js
                with open(NAV_HTML, 'w', encoding='utf-8') as f:
                    f.write('\n'.join(lines) + '\n')
                break
    print(f'OK {OUT} skills={len(data["skills"])} platformSkills={len(data["platformSkills"])} openSource={len(data["openSource"])} routes={len(TASK_ROUTES)} banks={len(DATA_BANKS)} html_synced={os.path.exists(NAV_HTML)}')

if __name__ == '__main__':
    main()