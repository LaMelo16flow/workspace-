// Saves the agent's change on the branch agent/<issue>, offers it as a pull request and answers in the issue.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const r = JSON.parse(fs.readFileSync('result.json', 'utf8')), { NUMBER, BASE, REPO, TITLE, GH_TOKEN } = process.env, branch = 'agent/' + NUMBER;
const sh = (c, a, o) => execFileSync(c, a, { encoding: 'utf8', ...o }), git = (...a) => sh('git', ['-C', 'project', ...a]);
let where = '';
if (r.files?.length) {
  git('add', '-A'); git('-c', 'user.name=Free agent', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com', 'commit', '-qm', `${TITLE.slice(0, 120)} (#${NUMBER})`);
  git('-c', 'http.https://github.com/.extraheader=AUTHORIZATION: basic ' + Buffer.from('x-access-token:' + GH_TOKEN).toString('base64'), 'push', '-q', `https://github.com/${REPO}.git`, `HEAD:refs/heads/${branch}`);
  const open = JSON.parse(sh('gh', ['pr', 'list', '-R', REPO, '--head', branch, '--json', 'url']))[0]?.url; let url = open;
  if (!url) try { url = sh('gh', ['pr', 'create', '-R', REPO, '--base', BASE, '--head', branch, '--title', TITLE.slice(0, 120), '--body', `Made by the free agent for #${NUMBER}. Nothing is in the project until you merge it.`]).trim() } catch { console.log('GitHub did not let the workflow open a pull request') }
  where = url ? `\n\n**Nothing is in your project yet.** Look at the change and merge it if you like it: ${url}` : `\n\n**Nothing is in your project yet.** Look at the change here, then press **Create pull request** and **Merge**: https://github.com/${REPO}/compare/${encodeURIComponent(BASE)}...${branch}?expand=1`;
  where += `\n\nFiles: ${r.files.slice(0, 12).map(f => '`' + f.replace(/`/g, '') + '`').join(', ')}${r.files.length > 12 ? ' and more' : ''}. Only checked for broken code; the project was not run.`;
}
const claude = `https://claude.ai/new?q=${encodeURIComponent(`In my GitHub repository ${REPO}, do the job in issue #${NUMBER}: https://github.com/${REPO}/issues/${NUMBER}. The free agent could not finish it.${r.files?.length ? ` Its unfinished work is on the branch ${branch}.` : ''} Read CLAUDE.md and STATUS.md first.`)}`;
const help = ` [Give it to Claude](${claude}), or write "try again" here`;
const keys = `| Free AI | Make a key | Save it with the name |\n|---|---|---|\n| NVIDIA, the largest limit | https://build.nvidia.com/settings/api-keys | \`NVIDIA_API_KEY\` |\n| Gemini (do not link billing) | https://aistudio.google.com/apikey | \`GEMINI_API_KEY\` |\n| OpenRouter | https://openrouter.ai/settings/keys | \`OPENROUTER_API_KEY\` |\n\nSave them at https://github.com/${REPO}/settings/secrets/actions/new`;
const say = {
  done: r.text || 'Done.', question: `**I need an answer first:** ${r.text}\n\nWrite it here and I continue.`,
  broken: `${r.text}\n\n**Do not merge this yet.** Part of the code is broken: ${(r.bad || []).join('; ').slice(0, 800)}\n\n${help.trim()}.`,
  long: `I did not finish in the turns I have.${help} to continue.`, busy: `All free AIs are busy now.${help} in a few minutes.`,
  used: `The free limits for today are used up. They start again within a day.${help} then. More keys give you more each day:\n\n${keys}.`,
  nokey: `The free agent needs at least one key. Each one you add gives you more each day.\n\n${keys}, then write "try again" here.\n\nNever paste a key in this issue: everyone can read it.`,
  badkey: `The saved key was not accepted. Make a new one, save it at https://github.com/${REPO}/settings/secrets/actions with the same name, then write "try again" here.`,
}[r.state];
fs.writeFileSync('answer.md', `<!-- agent:${r.state} -->\n` + say + where + (r.by ? `\n\n<sub>Free AI used: ${r.by}</sub>` : ''));
sh('gh', ['issue', 'comment', NUMBER, '-R', REPO, '-F', 'answer.md']);
