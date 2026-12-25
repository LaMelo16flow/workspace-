// "target": says which project and branch this job is for. "apply": puts the agent's earlier change back, so a follow-up continues from it.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { PROJECTS, projectOf, patchOf } from './projects.mjs';
const e = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')), name = projectOf(e.issue.body), p = PROJECTS[name];
if (process.argv[2] === 'target') fs.appendFileSync(process.env.GITHUB_OUTPUT, `repo=${p.repo}\nbranch=${p.branch}\nname=${name}\n`);
else { const own = `agent/workplace-${e.issue.number}`, url = `https://github.com/LaMelo16flow/${p.repo}`;
  // a follow-up continues from the agent's own branch when there is one, else from the patch in its last answer
  try { if (execFileSync('git', ['ls-remote', url, 'refs/heads/' + own], { encoding: 'utf8' }).trim()) { execFileSync('git', ['-C', 'project', 'fetch', '-q', '--depth', '1', 'origin', own]); execFileSync('git', ['-C', 'project', 'checkout', '-q', '-B', own, 'FETCH_HEAD']); execFileSync('git', ['-C', 'project', 'reset', '-q', '--soft', 'origin/' + p.branch], { stdio: 'ignore' }); console.log('Continuing from', own); process.exit() } } catch (x) { console.log('Branch not used:', x.message.split('\n')[0]) }
  const last = JSON.parse(fs.readFileSync('comments.json', 'utf8')).filter(c => c.bot && patchOf(c.body)).at(-1);
  if (last) { fs.writeFileSync('prev.patch', patchOf(last.body)); try { execFileSync('git', ['-C', 'project', 'apply', '--whitespace=nowarn', '../prev.patch']); console.log('Continuing from the earlier change') } catch { console.log('The earlier change no longer fits; starting fresh') } } }
