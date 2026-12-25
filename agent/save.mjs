// Answers in the issue. A change goes in the comment as a patch; the owner approves it in My workplace, and only then is it put in the project.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { createSign } from 'node:crypto';
const r = JSON.parse(fs.readFileSync('result.json', 'utf8')), { NUMBER, REPO, PROJECT_NAME } = process.env, sh = (c, a, o) => execFileSync(c, a, { encoding: 'utf8', maxBuffer: 5e7, ...o });
let where = '';
// A pass of one hour, for this one project only, from the owner's private GitHub app
async function appPass() {
  try {
    const a = JSON.parse(process.env.AGENT_APP || 'null'); if (!a) return ''; const e = o => Buffer.from(JSON.stringify(o)).toString('base64url'), t = Math.floor(Date.now() / 1000), h = e({ alg: 'RS256', typ: 'JWT' }) + '.' + e({ iat: t - 60, exp: t + 500, iss: String(a.id) });
    const ask = (p, o) => fetch((process.env.GH_API || 'https://api.github.com') + p, { ...o, headers: { authorization: `Bearer ${h}.${createSign('RSA-SHA256').update(h).sign(a.pem, 'base64url')}`, accept: 'application/vnd.github+json', 'user-agent': 'my-workplace' } }).then(r => r.json());
    const i = (await ask('/app/installations')).find(x => x.account?.login === 'LaMelo16flow'), d = await ask(`/app/installations/${i.id}/access_tokens`, { method: 'POST', body: JSON.stringify({ repositories: [process.env.PROJECT_REPO], permissions: { contents: 'write' } }) });
    if (d.token) console.log('::add-mask::' + d.token); return d.token || '';
  } catch (e) { console.log('The GitHub app gave no pass:', e.message); return '' }
}
const { PROJECT_REPO, PROJECT_BRANCH } = process.env, AGENT_GITHUB_TOKEN = r.files?.length ? await appPass() || process.env.AGENT_GITHUB_TOKEN : '', own = `agent/workplace-${NUMBER}`;
if (r.files?.length) {
  sh('git', ['-C', 'project', 'add', '-A']);
  let pushed = false; // with the owner's key the change waits on its own branch of the project, pictures included
  if (AGENT_GITHUB_TOKEN && PROJECT_REPO) try {
    sh('git', ['-C', 'project', '-c', 'user.name=Free agent', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com', 'commit', '-qm', `Free agent: ${String(process.env.TITLE || '').replace(/^Agent:\s*/, '').slice(0, 100)} (workspace-#${NUMBER})`]);
    sh('git', ['-C', 'project', '-c', 'http.https://github.com/.extraheader=AUTHORIZATION: basic ' + Buffer.from('x-access-token:' + AGENT_GITHUB_TOKEN).toString('base64'), 'push', '-qf', `https://github.com/LaMelo16flow/${PROJECT_REPO}.git`, 'HEAD:refs/heads/' + own]);
    pushed = true; sh('git', ['-C', 'project', 'reset', '-q', '--soft', 'HEAD~1']);
  } catch (e) { console.log('Could not save the branch:', String(e.message).split('\n')[0]) }
  const patch = sh('git', ['-C', 'project', 'diff', '--cached', '--binary', '--', '.', ':!*.png', ':!*.jpg', ':!*.jpeg', ':!*.webp', ':!*.glb', ':!*.wav', ':!*.mp3']), pictures = r.files.filter(f => /\.(png|jpe?g|webp)$/i.test(f));
  if (patch.length > 30000 && !pushed) { r.state = 'big'; r.files = [] }
  else { const fence = '~'.repeat(Math.max(4, ...[...patch.matchAll(/~+/g)].map(m => m[0].length + 1)));
    where = `\n\n**Nothing is in ${PROJECT_NAME} yet.** Approve it in My workplace.` + (pictures.length ? (pushed ? `\n\n${pictures.map(f => `![${f}](https://raw.githubusercontent.com/LaMelo16flow/${PROJECT_REPO}/${own}/${f.split('/').map(encodeURIComponent).join('/')})`).join('\n')}` : `\n\nThe pictures could not be kept: connect GitHub in My workplace (Connect), then write "try again".`) : '')
      + (patch.length <= 30000 ? `\n\n<details><summary>The change</summary>\n\n${fence}diff\n${patch.slice(0, 12000)}\n${fence}\n</details>\n<!-- patch:${Buffer.from(patch).toString('base64')} -->` : '')
      + `\n\nOnly checked for broken code; the project was not run.` + (pushed ? `\n<!-- branch:${PROJECT_REPO}:${own}:${PROJECT_BRANCH} -->` : ''); }
}
const claude = `https://claude.ai/new?q=${encodeURIComponent(`In my project ${PROJECT_NAME}, do the job in https://github.com/${REPO}/issues/${NUMBER}. The free agent could not finish it. Read CLAUDE.md and STATUS.md of that project first.`)}`;
const help = ` [Give it to Claude](${claude}), or write "try again" here`;
const keys = `| Free AI | Make a key | Save it with the name |\n|---|---|---|\n| NVIDIA, the largest limit | https://build.nvidia.com/settings/api-keys | \`NVIDIA_API_KEY\` |\n| Gemini (do not link billing) | https://aistudio.google.com/apikey | \`GEMINI_API_KEY\` |\n| OpenRouter | https://openrouter.ai/settings/keys | \`OPENROUTER_API_KEY\` |\n\nSave them at https://github.com/${REPO}/settings/secrets/actions/new`;
const say = {
  done: r.text || 'Done.', question: `**I need an answer first:** ${r.text}\n\nWrite it here and I continue.${r.options?.length ? `\n\n${r.options.map(o => '- ' + o).join('\n')}\n<!-- options:${Buffer.from(JSON.stringify(r.options)).toString('base64')} -->` : ''}`,
  broken: `${r.text}\n\n**Do not approve this yet.** Part of the code is broken: ${(r.bad || []).join('; ').slice(0, 800)}\n\n${help.trim()}.`,
  big: `The change is too large for the free agent to hand over.${help}.`,
  long: `I did not finish in the turns I have.${help} to continue.`, busy: `All free AIs are busy now.${help} in a few minutes.`,
  used: `The free limits for today are used up. They start again within a day.${help} then. More keys give you more each day:\n\n${keys}.`,
  nokey: `The free agent needs at least one key. Each one you add gives you more each day.\n\n${keys}, then write "try again" here.\n\nNever paste a key in this issue: everyone can read it.`,
  badkey: `The saved key was not accepted. Make a new one, save it at https://github.com/${REPO}/settings/secrets/actions with the same name, then write "try again" here.`,
}[r.state];
fs.writeFileSync('answer.md', `<!-- agent:${r.state} -->\n` + say + where + (r.by ? `\n\n<sub>Free AI used: ${r.by}</sub>` : ''));
sh('gh', ['issue', 'comment', NUMBER, '-R', REPO, '-F', 'answer.md']);
if (process.env.AGENT_PUSH) try { const { push } = await import('./push.mjs'); console.log('Notification:', await push(process.env.AGENT_PUSH, { title: PROJECT_NAME, body: ({ done: r.files?.length ? 'A change is ready to check. ' : 'Done. ', question: 'The agent has a question: ' }[r.state] || 'The agent stopped. Open the app to see why. ') + (['done', 'question'].includes(r.state) ? String(r.text || '').slice(0, 140) : ''), tag: 'job-' + NUMBER })) } catch (e) { console.log('No notification:', e.message) }
