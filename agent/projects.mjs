// The projects the free agent works on. It always runs here, in workspace-, with this repository's keys.
export const PROJECTS = {
  'My workplace': { repo: 'workspace-', branch: 'main' },
  'Primal Bond': { repo: 'Primal-Bond', branch: 'main' },
  'THE LAST BREATH': { repo: 'zombie-survival', branch: 'the-last-breath' },
  'Dead Ground': { repo: 'zombie-survival', branch: 'main' },
  'AI-BATTLE-ROYAL': { repo: 'AI-BATTLE-ROYAL', branch: 'main' },
};
export const projectOf = body => { const m = String(body || '').match(/###\s*Project\s*\n+\s*([^\n]+)/); return PROJECTS[m?.[1].trim()] ? m[1].trim() : 'My workplace' };
// The change travels as a patch inside the agent's comment, because this repository may not push to the others
export const patchOf = body => { const m = String(body || '').match(/<!-- patch:([A-Za-z0-9+/=]+) -->/); return m ? Buffer.from(m[1], 'base64').toString('utf8') : '' };
