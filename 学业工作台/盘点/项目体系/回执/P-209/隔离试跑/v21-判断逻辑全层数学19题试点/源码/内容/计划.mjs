import { SUBJECT_CODES } from '../数据/读取.mjs';

export function renderPlan({ stage, today, escapeHtml }) {
function daysBetween(a, b) {
  return Math.round((Date.UTC(...b.split('-').map((n, i) => i === 1 ? Number(n) - 1 : Number(n))) - Date.UTC(...a.split('-').map((n, i) => i === 1 ? Number(n) - 1 : Number(n)))) / 86400000);
}
const BASE_DATE = '2026-12-30';
const examDate = stage.examDate?.date || '';
const daysLeft = examDate ? daysBetween(BASE_DATE, examDate) : null;
const todayItems = (today.items || []).map((it, i) => `<div class="p2-task${i === 0 ? ' is-on' : ''}" data-task-index="${i}"><div class="p2-task-title">${escapeHtml(it.title)}</div><div class="p2-task-meta"><span class="p2-tag p2-tag--unit">${escapeHtml(it.unitId)}</span><span class="p2-tag">${escapeHtml(it.reasonCode)}</span><span class="p2-tag">${escapeHtml(String(it.minutes))} 分钟</span></div></div>`).join('');

const stageScope = stage.scope?.sections || {};
const scopeChips = Object.entries(stageScope).map(([code, v]) => {
  const sName = (SUBJECT_CODES.find(([c]) => c === code) || [code, code])[1];
  const core = (v.core || []).join(' ');
  const safe = (v.safe || []).join(' ');
  return `<span class="p2-scope"><b>${escapeHtml(sName)}</b>${core || '—'}${safe ? ' · ' + safe : ''}</span>`;
}).join('');
  return { BASE_DATE, examDate, daysLeft, todayItems, scopeChips };
}
