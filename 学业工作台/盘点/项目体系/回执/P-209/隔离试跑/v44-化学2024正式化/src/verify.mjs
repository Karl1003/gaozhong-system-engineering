import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { reportsDir, writeJson, ensureDirs } from './paths.mjs';
import { runExternalValidation } from './external-validate.mjs';
import { runSelftest } from './v1-compat-selftest.mjs';
import { buildSample } from './build-sample.mjs';

const BASE_DATE = '2027-01-02';

function main() {
  ensureDirs();
  const startedAt = new Date().toISOString();

  const external = runExternalValidation();
  const selftest = runSelftest();
  const sample = buildSample();

  const gates = {
    A_externalMetaAndInstances: external.overallPass,
    B_v1CompatSelftest: selftest.failed === 0,
    C_hb016SampleIntegrity: sample.allArtifactsIntact
      && external.overallPass
      && selftest.failed === 0,
  };
  const overallPass = Object.values(gates).every(Boolean);

  const report = {
    baseDate: BASE_DATE,
    startedAt,
    finishedAt: new Date().toISOString(),
    suite: 'P209_V44_VERIFY',
    overallPass,
    gates,
    external: {
      overallPass: external.overallPass,
      gates: external.gates,
      counts: external.counts,
      toolVersions: external.toolVersions,
    },
    v1CompatSelftest: {
      passed: selftest.passed,
      total: selftest.total,
      failed: selftest.failed,
      cases: selftest.cases.map((c) => ({ id: c.id, ok: c.ok, error: c.error ?? null, code: c.code ?? null })),
    },
    hb016Sample: {
      sampleDir: sample.sampleDir,
      manifestSha256: sample.manifestSha256,
      allArtifactsIntact: sample.allArtifactsIntact,
      artifactCount: sample.artifactIntegrity.length,
    },
    scope: '仅候选目录 v44 与本报告；未改 v36/v37/v38/v39/v40 及任何正式源/状态/回执/缺口账/接力入口；无 git、无部署、无打包。',
  };
  writeJson(path.join(reportsDir, 'verify-report.json'), report);

  console.log(`P209_V44_VERIFY ${overallPass ? 'PASS' : 'FAIL'} gates=${Object.values(gates).filter(Boolean).length}/${Object.keys(gates).length}`);
  for (const [name, ok] of Object.entries(gates)) console.log(`  [${ok ? 'PASS' : 'FAIL'}] ${name}`);
  console.log(`  external: ajvMeta=${external.gates.ajvMetaSchema} ajvV37=${external.gates.ajvV37Instance} ajvV39=${external.gates.ajvV39Instance} ajvV40=${external.gates.ajvV40Instance} python=${external.gates.pythonMetaAndInstances} deepequal=${external.gates.examDeepEqualV37} pins=${external.gates.artifactPins}`);
  console.log(`  v1 selftest: ${selftest.passed}/${selftest.total}`);
  console.log(`  sample artifacts: ${sample.artifactIntegrity.filter((i) => i.pass).length}/${sample.artifactIntegrity.length} intact`);
  process.exit(overallPass ? 0 : 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
