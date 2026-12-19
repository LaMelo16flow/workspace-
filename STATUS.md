# Status

Read this first. It says what is done and what is next, so nothing needs checking again.
Last updated: 2026-12-19, Windows app 1.2.0.

## Where things are

| What | Where |
|---|---|
| Windows app | [Releases page](https://github.com/LaMelo16flow/workspace-/releases/latest), built on GitHub from `main` |
| Public website | https://lamelodev-my-workplace.static.hf.space (Hugging Face Space `LaMeloDev/my-workplace`) |
| Version with Claude | The private artifact "My workplace" in the owner's Claude account |
| Task sheet | The private sheet "My workplace status" in the same account |

## All repositories

Each has its own `CLAUDE.md` (how to work there) and `STATUS.md` (what is done and next). Read those, not this list, once you know which project the task is about.

| Project | Repository | Branch |
|---|---|---|
| LC Store | `LaMelo16flow/Life-change-APP` | `main` |
| Primal Bond | `LaMelo16flow/Primal-Bond` | `main` |
| THE LAST BREATH | `LaMelo16flow/zombie-survival` | `the-last-breath` |
| Dead Ground (older game) | `LaMelo16flow/zombie-survival` | `main` |
| AI-BATTLE-ROYAL | `LaMelo16flow/AI-BATTLE-ROYAL` | `main`, nothing built yet |
| MeloDeV (copy of the Mr. Mak Workspace) | `LaMelo16flow/MeloDeV` | `main`, has its own `AGENTS.md` |

## Done

- App: tasks, notes, projects, chats, search, backup, 3D model, image and texture viewer
- Pictures first, then 3D for the chosen one, and sounds. Nothing joins a project without approval
- Windows app signs in to Hugging Face, Tripo and ElevenLabs by itself
- Agent (Claude version): Chats has "Give to agent". It opens a Claude chat with the job written; Claude follows `processes/workplace-agent.md` and writes the result back in the app
- Website is online. It opens empty and cannot sign in to these services

## Tested

- With pretend services: sign-in, pictures, 3D, sounds up to the cost check
- With real services: the Tripo and Hugging Face sign-in pages accept the app. ElevenLabs opens its sign-in, and checks the app only after that
- Not yet: a real Windows PC, a real sign-in, a real picture, 3D model or sound made from the app

## Next

1. Owner: install the Windows app on a PC, press Connections, sign in to each service, create one picture
2. Owner, for creating on the phone: add the `Tripo Helper` connector in Claude (its address is private, so it is not written here)
3. Owner: try the first agent job from the phone
4. Open idea: start the agent with one tap, without opening a chat. It needs a background task in the owner's Claude account, which the owner has not approved yet

## Good to know

- New Windows release: raise the version in `desktop/package.json` and `desktop/package-lock.json`, then update `main`
- The website does not update by itself: follow the steps at the top of `website/build.js`, then upload `website/out` to the Space
- Keep `oauth-client.json` online at its address, or the ElevenLabs sign-in stops working
- This repository is public: no keys, private addresses or personal details

## History

| Date | Change |
|---|---|
| 2026-12-19 | Claude version: agent jobs. The Windows app and website do not have them |
| 2026-12-19 | Every active project got `CLAUDE.md` and `STATUS.md`; list of repositories added here |
| 2026-12-19 | 1.2.0: ElevenLabs sign-in, public website, this file |
| 2026-12-19 | 1.1.0: Windows app connects to Tripo and Hugging Face by itself |
| 2026-12-19 | 1.0.0: first Windows app and website package |
