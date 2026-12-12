import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const content = path.join(root, 'content');
const out = path.join(content, 'indexes');
fs.mkdirSync(out, { recursive: true });
const read = rel => JSON.parse(fs.readFileSync(path.join(content, rel), 'utf8'));
const write = (name, obj) => fs.writeFileSync(path.join(out, name), JSON.stringify(obj, null, 2) + '\n', 'utf8');

const boardFiles = fs.readdirSync(path.join(content, 'knowledge/boards')).filter(f => f.endsWith('.json'));
const boards = boardFiles.map(f => {
  const b = read(`knowledge/boards/${f}`);
  return {
    id: b.board.id,
    subject: b.board.subject,
    title: b.board.title,
    count: b.cards.length,
    template: b.board.template || 'concept',
    status: b.board.status || 'active',
    route: b.board.route || `knowledge://board/${b.board.id}`
  };
}).sort((a, b) => a.id.localeCompare(b.id));

const boardIndex = { schema: 'board-index/v1', generatedFrom: 'content/knowledge/boards/*.json', updated: '2026-12-06', total: boards.length, boards };
write('board-index.json', boardIndex);

const methods = read('methods/registry.json');
const toolRegistry = read('toolbox/registry.json');
const toolIndex = {
  schema: 'tool-index/v1',
  generatedFrom: 'content/toolbox/registry.json',
  updated: toolRegistry.updated || '2026-12-06',
  total: toolRegistry.tools.length,
  groups: toolRegistry.groups,
  tools: toolRegistry.tools
};
write('tool-index.json', toolIndex);

const sections = read('build/sections.json');
const sectionIndex = {
  schema: 'build-section-index/v1',
  generatedFrom: 'content/build/sections.json',
  updated: sections.updated || '2026-12-06',
  total: sections.sections.length,
  quicklook: sections.quicklook,
  sections: sections.sections
};
write('build-section-index.json', sectionIndex);

const tables = read('build/tables.json');
const tableIndex = {
  schema: 'build-table-index/v1',
  generatedFrom: 'content/build/tables.json',
  updated: '2026-12-06',
  total: tables.tables.length,
  note: '由源仓表全文生成元数据索引；正文仍在 content/build/tables.json。',
  tables: tables.tables.map(t => ({
    id: t.id,
    boardId: t.boardId,
    sectionId: t.sectionId,
    title: t.title,
    type: t.type,
    volatility: t.volatility,
    decisionKey: t.decisionKey,
    priority: t.priority,
    domSectionId: t.domSectionId,
    heading: t.heading,
    rows: Array.isArray(t.rows) ? t.rows.length : t.rows,
    cols: t.cols,
    textLen: t.textLen,
    titleSource: t.titleSource,
    titleExtractedAt: t.titleExtractedAt,
    verifiedAt: t.verifiedAt,
    status: t.status,
    route: t.route
  }))
};
write('build-table-index.json', tableIndex);

const report = {
  generatedAt: new Date().toISOString(),
  indexes: {
    boards: { total: boardIndex.total, file: 'indexes/board-index.json' },
    tools: { total: toolIndex.total, file: 'indexes/tool-index.json' },
    sections: { total: sectionIndex.total, quicklook: 1, file: 'indexes/build-section-index.json' },
    tables: { total: tableIndex.total, file: 'indexes/build-table-index.json' }
  },
  methods: methods.methods.length,
  sourceCounts: { boards: boardFiles.length, tools: toolRegistry.tools.length, sections: sections.sections.length, tables: tables.tables.length }
};
fs.writeFileSync(path.join(content, 'reports/build-indexes.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
