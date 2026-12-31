import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createReport } from './报告.mjs';

export function writeArtifacts(context) {
  const { paths, html, qualityReview, daysLeft, records, boardNamedCount, missingRows, essenceStats, lectureStats, curationStats, coverageStats, qualityStats } = context;
  fs.writeFileSync(path.join(paths.here, 'index.html'), html, 'utf8');
  fs.writeFileSync(path.join(paths.here, 'quality-review-v48.json'), JSON.stringify(qualityReview, null, 2) + '\n', 'utf8');
  const sha256 = crypto.createHash('sha256').update(html).digest('hex');
  const report = createReport({ ...context, bytes: Buffer.byteLength(html), sha256 });
  fs.writeFileSync(path.join(paths.here, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log(`P-209 v5.1 preview written: bytes=${report.bytes} sha256=${sha256} daysLeft=${daysLeft} methods=${records.length} boards=${boardNamedCount} missingRows=${missingRows} essence=${JSON.stringify(essenceStats)} lecture=${JSON.stringify(lectureStats)} curation=${JSON.stringify(curationStats)} coverage=${JSON.stringify(coverageStats)} quality=${JSON.stringify(qualityStats)} review=${JSON.stringify(qualityReview.summary)}`);
  return report;
}
