import fs from 'node:fs';
const NEW = 'f4742a02c74720816ad086c4ddc3f1a5016a8b7f6f1c5bdcc2c26a9c28f213d7';
const OLD = '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9';
const root = 'E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/prototype/v2-split/';
const targets = [
  ['验收-应试模块.mjs', [
    'englishPack.sourceHashes.modelsSha256 === \'' + NEW + '\'',
    'chinesePack.sourceHashes.modelsSha256 === \'' + NEW + '\'',
    'rep1.examPatch.english.sourceHashes.modelsSha256 === \'' + NEW + '\'',
    'rep1.examPatch.chinese.sourceHashes.modelsSha256 === \'' + NEW + '\'',
  ]],
  ['skill/p209-split-maintain/scripts/重建并校验.mjs', [
    'exam.english.sourceHashes.modelsSha256 === \'' + NEW + '\'',
    'exam.chinese.sourceHashes.modelsSha256 === \'' + NEW + '\'',
  ]],
];
for (const [rel, pats] of targets) {
  let t = fs.readFileSync(root + rel, 'utf8');
  for (const p of pats) {
    if (!t.includes(p)) throw new Error('missing pattern in ' + rel + ': ' + p.slice(0, 40));
    t = t.split(p).join(p.replace(NEW, OLD));
  }
  fs.writeFileSync(root + rel, t, 'utf8');
  console.log('reverted', rel, pats.length);
}
