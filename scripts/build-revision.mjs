import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const commit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
// A local build with tracked edits cannot be identified by HEAD alone.
const changes = execFileSync('git', ['status', '--porcelain'], {
  encoding: 'utf8',
}).trim();
writeFileSync(new URL('../public/build-revision.json', import.meta.url),
  JSON.stringify({ commit: changes ? null : commit }) + '\n');
