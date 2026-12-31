import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { applyCuration, summarizeCuration } from '../../curation.mjs';

export const SUBJECT_CODES = [['YW', '语文'], ['SX', '数学'], ['YY', '英语'], ['WL', '物理'], ['HX', '化学'], ['SW', '生物'], ['unassigned', '未分科']];

function readJson(workspace, relative) {
  return JSON.parse(fs.readFileSync(path.join(workspace, relative), 'utf8'));
}

function fileHash(workspace, relative) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(workspace, relative))).digest('hex');
}

export async function loadSources(paths) {
  const workspace = paths.workspace;
  const six = readJson(workspace, '盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json');
  const stage = readJson(workspace, '盘点/项目体系/回执/P-208/stage-pack.example.v0.json');
  const today = readJson(workspace, '盘点/项目体系/回执/P-201/todayPlan.example.json');
  const meta = readJson(workspace, 'content/knowledge/exam-structured/meta.json');
  const e04Css = fs.readFileSync(path.join(workspace, '盘点/项目体系/回执/P-206/e04/exam-method.css'), 'utf8');
  const renderer = await import(pathToFileURL(path.join(workspace, '盘点/项目体系/回执/P-206/e04/render-exam-method.js')).href);
  const renderExamMethod = renderer.renderExamMethod;
  const escapeHtml = renderer.escapeHtml;
  const rawRecords = [];
  for (const [code] of SUBJECT_CODES) {
    const doc = readJson(workspace, 'content/knowledge/exam-structured/' + code + '.json');
    rawRecords.push(...doc.records);
  }
  if (rawRecords.length !== meta.totalRecords) throw new Error('records mismatch ' + rawRecords.length);
  const records = rawRecords.map(applyCuration);
  const curationStats = summarizeCuration(rawRecords);
  const boardTitles = { unassigned: '未分科板块' };
  for (const file of fs.readdirSync(path.join(workspace, 'content/knowledge/boards')).filter((name) => name.endsWith('.json'))) {
    const board = readJson(workspace, 'content/knowledge/boards/' + file);
    if (board.board && board.board.id) boardTitles[board.board.id] = board.board.title || board.board.name || board.board.id;
  }
  const boardRowCounts = {};
  const countBySubject = {};
  for (const record of records) {
    const boardId = record.boardId || 'unassigned';
    boardRowCounts[boardId] = (boardRowCounts[boardId] || 0) + 1;
    const subject = record.subject || '未分科';
    countBySubject[subject] = (countBySubject[subject] || 0) + 1;
  }
  const boardNamedCount = Object.keys(boardRowCounts).filter((id) => id !== 'unassigned').length;
  const sourceHashes = {
    six: fileHash(workspace, '盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json'),
    stage: fileHash(workspace, '盘点/项目体系/回执/P-208/stage-pack.example.v0.json'),
    today: fileHash(workspace, '盘点/项目体系/回执/P-201/todayPlan.example.json'),
    p206Meta: fileHash(workspace, 'content/knowledge/exam-structured/meta.json')
  };
  return { six, stage, today, meta, e04Css, renderExamMethod, escapeHtml, records, curationStats, boardTitles, boardRowCounts, boardNamedCount, countBySubject, sourceHashes };
}
