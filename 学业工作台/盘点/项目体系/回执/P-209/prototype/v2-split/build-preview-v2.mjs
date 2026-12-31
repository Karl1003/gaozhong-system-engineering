import { buildPreview } from './源码/编排.mjs';
import { writeArtifacts } from './源码/报告/写出.mjs';
import { runInternalChecks } from './源码/报告/内部检查.mjs';

const context = await buildPreview(import.meta.url);
writeArtifacts(context);
runInternalChecks(context);
