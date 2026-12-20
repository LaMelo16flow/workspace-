// "target": says which project and branch this job is for. "apply": puts the agent's earlier change back, so a follow-up continues from it.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { PROJECTS, projectOf, patchOf } from './projects.mjs';
const e = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')), name = projectOf(e.issue.body), p = PROJECTS[name];
if (process.argv[2] === 'target') fs.appendFileSync(process.env.GITHUB_OUTPUT, `repo=${p.repo}\nbranch=${p.branch}\nname=${name}\n`);
else { const last = JSON.parse(fs.readFileSync('comments.json', 'utf8')).filter(c => c.bot && patchOf(c.body)).at(-1);
  if (last) { fs.writeFileSync('prev.patch', patchOf(last.body)); try { execFileSync('git', ['-C', 'project', 'apply', '--whitespace=nowarn', '../prev.patch']); console.log('Continuing from the earlier change') } catch { console.log('The earlier change no longer fits; starting fresh') } } }
