// "target": says which project and branch this job is for. "apply": puts the agent's earlier change back, so a follow-up continues from it.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { PROJECTS, projectOf, patchOf } from './projects.mjs';
const e = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')), name = projectOf(e.issue.body), p = PROJECTS[name];
if (process.argv[2] === 'target') fs.appendFileSync(process.env.GITHUB_OUTPUT, `repo=${p.repo}\nbranch=${p.branch}\nname=${name}\n`);
else { const own = `agent/workplace-${e.issue.number}`, url = `https://github.com/LaMelo16flow/${p.repo}`;
  // Adds only what that branch changed to the newest version of the project, so work done meanwhile is never undone
  const git = (a, o) => execFileSync('git', ['-C', 'project', ...a], { maxBuffer: 2e8, ...o }), take = b => {
    try { if (!execFileSync('git', ['ls-remote', url, 'refs/heads/' + b], { encoding: 'utf8' }).trim()) return false;
      git(['fetch', '-q', '--depth', '2', url, b]); git(['apply', '--index', '--3way', '--whitespace=nowarn', '-'], { input: git(['diff', '--binary', 'FETCH_HEAD~1', 'FETCH_HEAD']) }); console.log('Continuing from', b); return true
    } catch (x) { console.log('Branch not used:', b, x.message.split('\n')[0]); git(['reset', '-q', '--hard']); return false } };
  // a follow-up continues from the agent's own branch; a job about a new 3D model starts from the branch where My workplace put its files; else the patch in the last answer
  const from = (e.issue.body || '').match(/###\s*Files branch\s*\n+\s*(workplace\/asset-[a-z0-9-]+)\s*$/)?.[1];
  if (take(own) || from && take(from)) process.exit();
  const last = JSON.parse(fs.readFileSync('comments.json', 'utf8')).filter(c => c.bot && patchOf(c.body)).at(-1);
  if (last) { fs.writeFileSync('prev.patch', patchOf(last.body)); try { execFileSync('git', ['-C', 'project', 'apply', '--whitespace=nowarn', '../prev.patch']); console.log('Continuing from the earlier change') } catch { console.log('The earlier change no longer fits; starting fresh') } } }
