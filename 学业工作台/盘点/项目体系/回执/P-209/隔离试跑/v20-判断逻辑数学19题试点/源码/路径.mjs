import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function createPaths(metaUrl) {
  const here = path.dirname(fileURLToPath(metaUrl));
  return {
    here,
    workspace: path.resolve(here, '../../../../../..')
  };
}
