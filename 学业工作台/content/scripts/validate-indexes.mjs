import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const content = path.join(root, 'content');
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const errors = [];
const ids = list => new Set(list.map(x => x.id));
const sameSet = (a, b, label) => {
  const onlyA = [...a].filter(x => !b.has(x));
  const onlyB = [...b].filter(x => !a.has(x));
  if (onlyA.length) errors.push(`${label}: only in source ${onlyA.slice(0, 5).join(',')}`);
  if (onlyB.length) errors.push(`${label}: only in index ${onlyB.slice(0, 5).join(',')}`);
};

const boardFiles = fs.readdirSync(path.join(content, 'knowledge/boards')).filter(f => f.endsWith('.json'));
const boardSource = boardFiles.map(f => read(path.join(content, 'knowledge/boards', f)));
const boardIndex = read(path.join(content, 'indexes/board-index.json'));
sameSet(ids(boardSource.map(b => b.board)), ids(boardIndex.boards), 'boards');
if (boardIndex.boards.length !== 43) errors.push(`board index total ${boardIndex.boards.length} != 43`);
for (const b of boardSource) {
  const row = boardIndex.boards.find(x => x.id === b.board.id);
  if (!row) continue;
  if (row.count !== b.cards.length) errors.push(`${b.board.id}: index count ${row.count} != ${b.cards.length}`);
  if (!row.template) errors.push(`${b.board.id}: missing template`);
}

const toolSource = read(path.join(content, 'toolbox/registry.json'));
const toolIndex = read(path.join(content, 'indexes/tool-index.json'));
sameSet(ids(toolSource.tools), ids(toolIndex.tools), 'tools');
if (toolIndex.total !== 17) errors.push(`tool index total ${toolIndex.total} != 17`);

const methodSource = read(path.join(content, 'methods/registry.json'));
if (methodSource.methods.length !== 18) errors.push(`methods ${methodSource.methods.length} != 18`);

const sectionSource = read(path.join(content, 'build/sections.json'));
const sectionIndex = read(path.join(content, 'indexes/build-section-index.json'));
sameSet(ids(sectionSource.sections), ids(sectionIndex.sections), 'sections');
if (sectionIndex.total !== 52) errors.push(`section index total ${sectionIndex.total} != 52`);
if (!sectionIndex.quicklook) errors.push('section index missing quicklook');

const tableSource = read(path.join(content, 'build/tables.json'));
const tableIndex = read(path.join(content, 'indexes/build-table-index.json'));
sameSet(ids(tableSource.tables), ids(tableIndex.tables), 'tables');
if (tableIndex.total !== 64) errors.push(`table index total ${tableIndex.total} != 64`);

const report = {
  schemaVersion: 'indexes/v1',
  generatedAt: new Date().toISOString(),
  counts: {
    boards: boardIndex.boards.length,
    tools: toolIndex.tools.length,
    methods: methodSource.methods.length,
    sections: sectionIndex.sections.length,
    quicklook: sectionIndex.quicklook ? 1 : 0,
    tables: tableIndex.tables.length
  },
  errors
};
fs.writeFileSync(path.join(content, 'reports/validate-indexes.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
if (errors.length) process.exitCode = 1;
