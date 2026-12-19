// Carries a job from My workplace to the free agent on GitHub and brings the answer back. Needs the gh command.
//   node agent/courier.mjs start  <repository> <job file> [game]   opens the job, prints its number
//   node agent/courier.mjs reply  <repository> <number> <text file>  answers a question or asks for more
//   node agent/courier.mjs wait   <repository> <number>             waits up to 9 minutes, prints JSON; run it again while state is "working"
//   node agent/courier.mjs merge  <repository> <number> <branch>    puts the approved change in the project
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const [what, repo, a, b] = process.argv.slice(2), R = 'repos/LaMelo16flow/' + repo;
if (!['workspace-', 'Primal-Bond', 'AI-BATTLE-ROYAL', 'zombie-survival'].includes(repo)) throw Error('The free agent is not in that repository.');
const gh = (path, data, method) => JSON.parse(execFileSync('gh', ['api', path, ...(data || method ? ['--method', method || 'POST', '--input', '-'] : [])], { encoding: 'utf8', input: JSON.stringify(data || {}), maxBuffer: 5e7 }) || '{}');
const comments = n => { const out = []; for (let p = 1; ; p++) { const l = gh(`${R}/issues/${n}/comments?per_page=100&page=${p}`); out.push(...l); if (l.length < 100) return out } };
const bot = c => c.user.login === 'github-actions[bot]';
if (what === 'start') {
  const job = fs.readFileSync(a, 'utf8').trim().slice(0, 8000), game = repo === 'zombie-survival' ? `### Game\n\n${b === 'Dead Ground' ? b : 'THE LAST BREATH'}\n\n` : '';
  console.log(gh(R + '/issues', { title: 'Agent: ' + job.replace(/\s+/g, ' ').slice(0, 90), body: `${game}### Job\n\n${job}` }).number);
} else if (what === 'reply') { gh(`${R}/issues/${a}/comments`, { body: fs.readFileSync(b, 'utf8').trim().slice(0, 8000) }); console.log('sent') }
else if (what === 'wait') {
  for (const end = Date.now() + 540000; ;) {
    const l = comments(a), last = l.at(-1);
    if (last && bot(last)) {
      const state = last.body.match(/<!-- agent:(\w+) -->/)?.[1] || 'failed', branch = 'agent/' + a; let diff = '', files = [];
      const pr = gh(`${R}/pulls?state=open&head=LaMelo16flow:${branch}`)[0], base = pr?.base.ref || last.body.match(/compare\/(.+?)\.\.\.agent/)?.[1];
      if (base) try { const c = gh(`${R}/compare/${base}...${encodeURIComponent(branch)}`); files = c.files.map(f => f.filename); diff = c.files.map(f => f.filename + '\n' + (f.patch || '(not text)').split('\n').filter(x => /^[-+]/.test(x)).join('\n')).join('\n\n').slice(0, 6000) } catch {}
      const text = last.body.replace(/<!--.*?-->\n?/g, '').split('\n\n**Nothing is in your project yet')[0].replace(/\n*<sub>[\s\S]*$/, '').trim();
      console.log(JSON.stringify({ state, text, by: last.body.match(/Free AI used: (.*?)<\/sub>/)?.[1], branch: files.length ? branch : '', base: base && decodeURIComponent(base), files, diff, url: `https://github.com/LaMelo16flow/${repo}/issues/${a}` })); break;
    }
    if (Date.now() > end) { console.log('{"state":"working"}'); break }
    await new Promise(ok => setTimeout(ok, 15000));
  }
} else if (what === 'merge') {
  const branch = 'agent/' + a, c = gh(`${R}/compare/${encodeURIComponent(b)}...${encodeURIComponent(branch)}`), no = c.files.filter(f => f.filename.startsWith('.github/'));
  if (no.length) throw Error('This change touches .github, so it must be looked at by hand.');
  const r = gh(`${R}/merges`, { base: b, head: branch, commit_message: `Free agent: approved change from #${a}` });
  gh(`${R}/issues/${a}`, { state: 'closed' }, 'PATCH'); console.log(JSON.stringify({ merged: true, commit: r.sha || 'already there' }));
} else throw Error('Use start, reply, wait or merge.');
