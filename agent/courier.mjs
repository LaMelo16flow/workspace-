// Carries a job from My workplace to the free agent and brings the answer back. Needs gh, and git with push access for "merge".
// Every job is an issue in LaMelo16flow/workspace-, which holds the keys; the project is named in it.
//   node agent/courier.mjs start <project> <job file> [kind]   kind: Game dev (default), Design or Documentation; opens the job, prints its number. Projects: see agent/projects.mjs
//   node agent/courier.mjs reply <number> <text file>   answers a question or asks for more
//   node agent/courier.mjs wait  <number>               waits up to 9 minutes, prints JSON; run it again while state is "working"
//   node agent/courier.mjs merge <number>               puts the approved change in the project
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { PROJECTS, projectOf, patchOf } from './projects.mjs';
const [what, a, b] = process.argv.slice(2), R = 'repos/LaMelo16flow/workspace-';
const gh = (p, data, method) => JSON.parse(execFileSync('gh', ['api', p, ...(data || method ? ['--method', method || 'POST', '--input', '-'] : [])], { encoding: 'utf8', input: JSON.stringify(data || {}), maxBuffer: 5e7 }) || '{}');
const comments = n => { const out = []; for (let p = 1; ; p++) { const l = gh(`${R}/issues/${n}/comments?per_page=100&page=${p}`); out.push(...l); if (l.length < 100) return out } };
const bot = c => c.user.login === 'github-actions[bot]', filesOf = p => [...p.matchAll(/^diff --git a\/(.+?) b\//gm)].map(m => m[1]);
if (what === 'start') {
  if (!PROJECTS[a]) throw Error('Unknown project. Use one of: ' + Object.keys(PROJECTS).join(', '));
  const job = fs.readFileSync(b, 'utf8').trim().slice(0, 8000);
  console.log(gh(R + '/issues', { title: 'Agent: ' + job.replace(/\s+/g, ' ').slice(0, 90), body: `### Project\n\n${a}\n\n### Kind\n\n${['Design', 'Documentation'].includes(process.argv[5]) ? process.argv[5] : 'Game dev'}\n\n### Job\n\n${job}` }).number);
} else if (what === 'reply') { gh(`${R}/issues/${a}/comments`, { body: fs.readFileSync(b, 'utf8').trim().slice(0, 8000) }); console.log('sent') }
else if (what === 'wait') {
  for (const end = Date.now() + 540000; ;) {
    const l = comments(a), last = l.at(-1);
    if (last && bot(last)) {
      const state = last.body.match(/<!-- agent:(\w+) -->/)?.[1] || 'failed', patch = patchOf(last.body);
      const text = last.body.replace(/<!--.*?-->\n?/g, '').split(/\n\n\*\*Nothing is in /)[0].replace(/\n*<sub>[\s\S]*$/, '').trim();
      console.log(JSON.stringify({ state, text, by: last.body.match(/Free AI used: (.*?)<\/sub>/)?.[1], project: projectOf(gh(`${R}/issues/${a}`).body), files: filesOf(patch), diff: patch.split('\n').filter(x => /^(diff --git|[-+](?![-+]{2} ))/.test(x)).map(x => x.replace(/^diff --git a\/(.+?) b\/.*/, '\n$1')).join('\n').trim().slice(0, 6000), url: `https://github.com/LaMelo16flow/workspace-/issues/${a}` })); break;
    }
    if (Date.now() > end) { console.log('{"state":"working"}'); break }
    await new Promise(ok => setTimeout(ok, 15000));
  }
} else if (what === 'merge') {
  const last = comments(a).filter(c => bot(c) && patchOf(c.body)).at(-1); if (!last) throw Error('There is no change to put in.');
  const patch = patchOf(last.body), name = projectOf(gh(`${R}/issues/${a}`).body), p = PROJECTS[name];
  if (filesOf(patch).some(f => /^\.(github|git)\//.test(f))) throw Error('This change touches .github, so it must be looked at by hand.');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'merge-')), git = (...x) => execFileSync('git', ['-C', dir, ...x], { encoding: 'utf8', maxBuffer: 5e7 });
  execFileSync('git', ['clone', '-q', '--depth', '1', '-b', p.branch, `https://github.com/LaMelo16flow/${p.repo}`, dir]);
  fs.writeFileSync(path.join(dir, '.agent.patch'), patch);
  try { git('apply', '--3way', '--whitespace=nowarn', '.agent.patch') } catch { throw Error(`The change no longer fits ${name}: the project changed since. Ask the free agent to do it again.`) }
  fs.rmSync(path.join(dir, '.agent.patch')); git('add', '-A');
  git('-c', 'user.name=Free agent', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com', 'commit', '-qm', `Free agent: ${gh(`${R}/issues/${a}`).title.replace(/^Agent:\s*/, '').slice(0, 100)} (workspace-#${a})`);
  git('-c', 'push.negotiate=true', 'push', '-q', 'origin', 'HEAD:' + p.branch);
  gh(`${R}/issues/${a}/comments`, { body: `Approved in My workplace and put in ${name}.` }); gh(`${R}/issues/${a}`, { state: 'closed' }, 'PATCH');
  console.log(JSON.stringify({ merged: true, project: name, commit: git('rev-parse', '--short', 'HEAD').trim() }));
} else throw Error('Use start, reply, wait or merge.');
