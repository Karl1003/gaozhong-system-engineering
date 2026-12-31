import { buildEssence, buildLectureScript, levelOf, LEVEL_ORDER, LEVEL_CLASS, LEVEL_HINT } from '../../essence.mjs';
import { hasFieldFix } from '../../curation.mjs';
import { missingCount } from '../数据/统计.mjs';
import { SUBJECT_CODES } from '../数据/读取.mjs';

function renderCoord(coord, escapeHtml) {
  const rows = [
    ['loc', '在哪儿', coord.loc, ''],
    ['prior', '承上', coord.prior, ''],
    ['next', '启下', coord.next, ''],
    ['level', '层级', coord.level, ''],
    ['boundary', '边界', coord.boundary, ' p2-citem--wide']
  ].filter(([, , text]) => text);
  return `<div class="p2-coord" data-coord="1"><div class="p2-cchead"><span class="p2-clabel">知识坐标</span><span class="p2-chint">在体系里为什么考它 · 和谁划清边界</span></div><dl class="p2-cgrid">${rows.map(([key, label, text, cls]) => `<div class="p2-citem${cls}" data-ckey="${key}"><dt>${label}</dt><dd>${escapeHtml(text)}</dd></div>`).join('')}</dl></div>`;
}

function renderEssence(r, escapeHtml) {
  const e = buildEssence(r);
  const core = e.core;
  const fixed = hasFieldFix(r);
  const pathHtml = e.path.map((s, i) => `<li><b>${i + 1}</b><span>${escapeHtml(s)}</span></li>`).join('');
  const anglesHtml = e.angles.map((t) => `<li>${escapeHtml(t)}</li>`).join('');
  const trapsHtml = e.traps.map((t) => `<li>${escapeHtml(t)}</li>`).join('');
  const mothersHtml = e.mothers.map((t) => `<li>${escapeHtml(t)}</li>`).join('');
  const examplesHtml = e.examples.length
    ? `<p class="p2-esub">示例片段</p><ul>${e.examples.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>`
    : `<p class="p2-egap">原卡未给示例：先用母题题干走一遍判断主线，不补写假例。</p>`;
  const badge = e.pathSource === 'curated'
    ? `<span class="p2-ebadge p2-ebadge--curated">判断主线 · 原卡缺步骤，据考察方向与易错点整理</span>`
    : `<span class="p2-ebadge">破题主线 · 原卡解题步骤</span>`;
  const fixBadge = fixed ? `<span class="p2-ebadge p2-ebadge--fix">编校修 · 已按原卡原文合并，P-206 待回填</span>` : '';
  const note = [
    e.pathSource === 'curated'
      ? '由 P-206 原卡考察方向、易错点、母题重组；本页共 13 条原卡缺步骤，判断主线已显式标注为整理，不冒充原文。'
      : '破题主线逐字取 P-206 原卡步骤，不增造知识点；标「名师本质句」的为编者据原卡定位提炼，不冒充原文。',
    fixed ? '本页编校：该条原卡切片被顿号或括号误切，展示层按原卡原文合并，P-206/P-402 源文件未改。' : '',
    '知识坐标逐字取原卡 original.value（定位 / 前置 / 后继 / 边界 / 层级），用于讲清“为什么考它、和谁划界”；原卡本义逐字取 original.value 的边界原句，不换字、不编造。'
  ].filter(Boolean).join(' ');
  const lecture = buildLectureScript(r);
  const coordHtml = renderCoord(e.coord, escapeHtml);
  const coordRow = [e.coord.loc, e.coord.prior, e.coord.next, e.coord.boundary, e.coord.level].filter(Boolean).join(' ');
  const lectureHtml = `<p class="p2-elecoord"><b>知识坐标</b>${escapeHtml(coordRow)}</p>` + lecture.paragraphs.map((p) => `<p><b>${escapeHtml(p.label)}</b>${escapeHtml(p.text)}</p>`).join('');
  const sourceBadge = e.sourceMeaningSource === 'boundary' ? '原卡本义 · 边界原句' : '原卡本义 · 原卡首句';
  const lv = levelOf(r);
  const lvhint = `<p class="p2-lvhint" data-level-hint="${escapeHtml(lv)}"><b>层级怎么用</b>${escapeHtml(LEVEL_HINT[lv] || '按原卡层级标注使用。')}</p>`;
  const sourceHtml = core
    ? `<p class="p2-srcquote" data-source-core="1"><span>${sourceBadge}</span>${escapeHtml(e.sourceMeaning)}</p>`
    : `<div class="p2-srcore" data-source-core="1"><span class="p2-sbadge">${sourceBadge}</span><p>${escapeHtml(e.sourceMeaning)}</p></div>`;
  return `<section class="p2-essence" data-essence="1" data-path-source="${e.pathSource}" data-authored="${core ? '1' : '0'}" data-field-fix="${fixed ? '1' : '0'}">
<header class="p2-ehead"><span class="p2-elabel">老师讲透</span>${badge}${fixBadge}<span class="p2-elen">口述稿 ${lecture.chars} 字</span></header>
${core ? `<div class="p2-acore" data-author-core="1"><span class="p2-abadge">名师本质句 · 编者提炼</span><p>${escapeHtml(core)}</p></div>${sourceHtml}` : sourceHtml}
${lvhint}
${coordHtml}
<div class="p2-egrid">
<div class="p2-eblock"><h4>题面怎么认</h4><ul>${anglesHtml}</ul></div>
<div class="p2-eblock"><h4>破题怎么走</h4><ol class="p2-osteps">${pathHtml}</ol></div>
<div class="p2-eblock"><h4>哪里会丢分</h4><ul>${trapsHtml}</ul></div>
<div class="p2-eblock"><h4>母题怎么问</h4><ul>${mothersHtml}</ul>${examplesHtml}</div>
</div>
<details class="p2-electure" data-lecture-block="1"><summary>老师口述稿 <span>点开照着讲一遍 · ${lecture.chars} 字</span></summary><div class="p2-elec-body" data-lecture-source="${lecture.pathSource}">${lectureHtml}</div></details>
<p class="p2-enote">${note}</p>
</section>`;
}

export function renderMethodLibrary({ records, boardTitles, countBySubject, coverageStats, renderExamMethod, escapeHtml }) {
const methodRows = [];
let missingRows = 0;
for (const r of records) {
  const f = r.fields || {};
  const mc = missingCount(r);
  if (mc > 0) missingRows += 1;
  const sName = r.subject || '未分科';
  const html = renderExamMethod(r);
  const txt = [r.id, r.cardId, r.name, r.boardId, sName, r.original?.gaokao || ''].join(' ').toLowerCase();
  const cnt = (o) => (o || []).length;
  const lv = levelOf(r);
  const lvCls = LEVEL_CLASS[lv] || 'other';
  const boardId = r.boardId || 'unassigned';
  const boardName = boardTitles[boardId] || boardId;
  methodRows.push(`<details class="p2-mrow" id="m-${r.id}" data-msubject="${escapeHtml(sName)}" data-level="${escapeHtml(lv)}" data-mboard="${escapeHtml(boardId)}" data-boardname="${escapeHtml(boardName)}" data-has-missing="${mc > 0 ? '1' : '0'}" data-search="${escapeHtml(txt)}">
<summary class="p2-msum"><span class="p2-msubject">${escapeHtml(sName)}</span><span class="p2-lvbadge p2-lvbadge--${lvCls}">${escapeHtml(lv)}</span><span class="p2-mname">${escapeHtml(r.name)}</span><span class="p2-mmeta"><code>${escapeHtml(r.cardId)}</code><span>${escapeHtml(r.boardId)}</span></span><span class="p2-mcounts"><span class="p2-epill">讲透</span><span>角 ${cnt(f.angles)}</span><span>步 ${cnt(f.steps)}</span><span>易 ${cnt(f.pitfalls)}</span><span>母 ${cnt(f.motherQuestions)}</span><span>例 ${cnt(f.examples)}</span>${mc ? `<span class="p2-mmiss">缺 ${mc}</span>` : ''}</span></summary>
<div class="p2-mbody">${renderEssence(r, escapeHtml)}${html}</div>
</details>`);
}

const methodChips = [['全部', records.length], ...SUBJECT_CODES.map(([, name]) => [name, countBySubject[name] || 0])]
  .map(([name, n]) => `<button type="button" class="p2-mchip${name === '数学' ? ' is-on' : ''}" data-mfilter="${name}">${name}<b>${n}</b></button>`).join('');
const levelChips = [['全部', '全部层级', records.length], ...LEVEL_ORDER.map((lv) => [lv, lv, coverageStats.byLevel[lv]?.total || 0])]
  .map(([val, label, n]) => `<button type="button" class="p2-lvchip${val === '全部' ? ' is-on' : ''}" data-lvfilter="${val}">${label}<b>${n}</b></button>`).join('');

const talkSeen = new Set();
const talkOptions = records.map((r) => {
  const key = (r.subject || '未分科') + '|' + r.name;
  if (talkSeen.has(key)) return '';
  talkSeen.add(key);
  return `<option value="${escapeHtml(r.name)}" label="${escapeHtml((r.subject || '未分科') + ' · ' + r.name)}"></option>`;
}).join('');
  return { methodRows, missingRows, methodChips, levelChips, talkOptions };
}
