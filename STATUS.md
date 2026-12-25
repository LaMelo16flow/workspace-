# Status

Read this first. It says what is done and what is next, so nothing needs checking again.
Last updated: 2026-12-25, Windows app 1.10.0.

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
- Agent (Claude version): "Give to agent" in Chats starts the background task "My workplace agent" in the owner's Claude account. It never runs on a schedule. It follows `processes/workplace-agent.md` and writes the result back in the app. If it cannot start, the job can open in a Claude chat
- The Claude version works on any PC or phone signed in to the owner's Claude account, with the same data. Added 3D models and sounds are saved online too (up to 10 MB each, about 55 MB in all)
- On Windows, the version to use is the Claude one, opened in a browser or installed with **Install on this PC** in the Claude desktop app. The `.exe` from GitHub keeps separate data
- Agent in the `.exe` (1.3.0): "Give to agent" opens a Claude chat in the browser with the job written, and the answer stays in that chat
- Free AI in the `.exe` (1.3.0): "Ask free AI" uses OpenRouter. It only uses models that cost nothing, switches when one is busy, and offers Claude when none answers. Free models may keep what they are sent, so no private shop data there
- Free agent: always runs here in `workspace-`, with this repository's keys, and works on any project in `agent/projects.mjs` (all but LC Store, whose code is private). A job is an issue here titled "Agent: ..." with a Project field. The change comes back as a patch in the issue and goes into the project only when the owner approves it in My workplace (`agent/courier.mjs merge`). It cannot run commands, delete files or touch `.github`
- The Claude version starts the free agent, shows its change and approves it, without leaving the app. "My workplace agent" carries the job with `agent/courier.mjs`, which uses a little of the owner's Claude limit
- Free agent without Claude (1.4.0): the website and the Windows app start jobs, show results and approve changes themselves, with the owner's GitHub key stored on that device (Chats → Free agent → Set it up). Kinds: Game dev, Design (concept pictures from the free FLUX model, a screen mockup page, a design document in design/<name>/) and Documentation (Markdown in docs/, also saved as notes in the app). Guides from Mr. Mak Workspace are in `agent/skills/` (MIT)
- With the secret `AGENT_GITHUB_TOKEN` in workspace-, each change waits on the branch `agent/workplace-<issue>` of its project; approving merges it. `HF_TOKEN` is optional, for a larger free picture quota
- One prompt box (1.5.0): on Workspace and in each project. A free AI in the app sorts the request, asks with tappable answers when something is missing, files tasks and notes under the right project, and starts the free agent. Only the owner's own words go to the public job page
- Connect (1.5.0): "Continue with Google" uses OpenRouter's own sign-in (PKCE) and the key comes back by itself. After the GitHub key is pasted once, the app looks which keys workspace- has and saves `AGENT_GITHUB_TOKEN` and `OPENROUTER_API_KEY` there, encrypted (`vendor/seal.js`). The GitHub key needs Contents, Issues and Secrets, Read and write. NVIDIA and Gemini keys must still be copied by the owner: those sites do not hand them to other apps
- Continue with GitHub (1.6.0, website only): GitHub makes a private app named "My workplace LaMelo xxxx" for that device (manifest flow), the owner picks the repositories, and nothing is copied. The app's key stays on the device and in the secret `AGENT_APP`; it gives passes of one hour. Pasting a key still works, and is the way in the Windows app. `agent.yml` accepts jobs from the owner or from such an app only
- Free making (1.6.0, website; in the Windows app for sounds and 3D when those services are not connected): pictures (FLUX.1 schnell), sounds and music (Stable Audio 3) and 3D shapes without colours (Space frogleo/Image-to-3D), called straight from the device with no key. Real calls worked on 2026-12-24. Guests get only a few runs a day per internet address, so the website also has "Continue with Hugging Face" (the Space's own sign-in, `hf_oauth` in `website/README.md`), which should count runs on the owner's account; not confirmed with a real account yet. The free amount is small, and these public services can stop without notice. The licence of the 3D shape service is not stated, so treat its shapes as drafts. TRELLIS (coloured 3D) was tried and refused for its quota
- Order for a new thing in a game (1.7.0, website and Windows app): concept picture, then 3D model, then in the game. The owner decides at each step: change the words and make new ones, make the 3D again, or send one forward. Nothing is rejected by itself. "Put it in the game" (in a 3D model's window) asks what it is, where and what it does, puts the GLB and its picture on the branch `workplace/asset-<name>` of the game, and starts a Game dev job whose body names that branch ("### Files branch"). Models go to `models/workplace/` (Primal Bond), `assets/props/` (THE LAST BREATH) or `models/`
- Follow-up jobs add only the agent's own change to the newest version of the game (`agent/prepare.mjs`, fixed 2026-12-24)
- Painted 3D (1.8.0): `src/paint3d.js` paints the free grey shape with its picture on the device in about a second: finds the camera angle, projects the picture, mirrors or softly fills the hidden side. No match means it stays grey. About 1.3 MB per model
- Pictures switch by themselves (1.8.0): FLUX, then Pollinations (no account at all, one picture every 45 seconds, a small mark in the corner), then Z-Image. The agent's own pictures also fall back to Pollinations
- Guests (1.8.0): without any sign-in the prompt box offers pictures, a sound or a task. Connect shows one step at a time
- First page (1.8.0): what waits for the owner, then projects with a cover (`COVER` in index.html) and the next step read from each game's STATUS.md
- Notifications (1.8.0, website): the agent's workflow sends Web Push itself (`agent/push.mjs`) with the secret `AGENT_PUSH`, one device at a time. On iPhone the app must be on the Home Screen. Encryption and signature were checked; not yet received on a real phone
- Moving 3D (1.9.0): `rig()` in `src/paint3d.js` finds legs, arms, head and tail in a shape and makes a skeleton with the clips idle, walk, run, slash, hurt, on the device. Checked on a two-legged hound, a four-legged stag and a robed person (it glides). Shapes with wings or without legs only sway or hop
- In the game without code (1.9.0): a game with `models/workplace/places.json` (Primal Bond 0.37) is offered as a form: thing, peaceful or enemy, where, size. The app makes one commit on `workplace/asset-<name>` (model, picture, line in `list.json`), and approving merges it. "Take it out of the game" removes it. Other games still use the free agent
- Try it and Play (1.9.0): opens any version of Primal Bond from GitHub through rawcdn.githack.com (jsDelivr refuses it: over 50 MB) in a sandboxed frame that cannot see the app's keys. Nothing is saved there
- THE LAST BREATH has the same form, Try it and Play (1.10.0): 14 places in Ashford County, branch `the-last-breath`. It is played with the phone sideways. Each approved creation there also builds a new Windows preview
- Not checked for real: saving to GitHub from the app. The tests use a pretend GitHub, and Claude's own connection refuses those write calls. The first save by the owner is the check
- Projects (1.5.0): the five projects are added by themselves, each with its work, tasks, notes, assets, chat and a Documents tab that shows `design/` and `docs/` from GitHub, with mockups that can be tried
- Mr. Mak Workspace 0.6.6 was compared on 2026-12-24, and the owner's reference video is in `knowledge/dream-game-video.md`.
- The agent is also saved here as `.claude/agents/workplace-agent.md`, for Claude Code on any PC
- Website is online and keeps its data in that browser

## Tested

- With pretend services: sign-in, pictures, 3D, sounds up to the cost check
- With real services: the Tripo and Hugging Face sign-in pages accept the app. ElevenLabs opens its sign-in, and checks the app only after that
- The real OpenRouter sign-in and a real answer from a free AI are not tested yet
- Not yet: a real Windows PC, a real sign-in, a real picture, 3D model or sound made from the app

## Next

1. Owner: on the website, open Connect: Continue with Google, GitHub and Hugging Face. All were tested with pretend services only; a first real job, and a first real model put in a game, are still to do
2. Owner, for creating on the phone: add the `Tripo Helper` connector in Claude (its address is private, so it is not written here)
3. One-tap agent: works, used by the owner for THE LAST BREATH on 2026-12-19
4. Free agent: the key saved here (`NVIDIA_API_KEY`) serves every project since 2026-12-20. Tested with a real AI on Primal Bond (question only, issue #2). Older job AI-BATTLE-ROYAL #2 still waits for approval in its own repository
5. Owner: install the Windows app on a PC, press Connections, sign in to each service, create one picture
6. Pull request #1 (Windows redesign, paid AI keys) is open and was not merged: decide if it is still wanted

## Good to know

- New Windows release: raise the version in `desktop/package.json` and `desktop/package-lock.json`, then update `main`
- The website does not update by itself: follow the steps at the top of `website/build.js`, then upload `website/out` to the Space
- Keep `oauth-client.json` online at its address, or the ElevenLabs sign-in stops working
- This repository is public: no keys, private addresses or personal details

## History

| Date | Change |
|---|---|
| 2026-12-20 | Agent task: when a run starts without a message id, it takes the oldest waiting job instead of stopping |
| 2026-12-25 | 1.10.0: THE LAST BREATH takes creations in seconds too, with Try it and Play |
| 2026-12-25 | 1.9.0: creatures that move, into Primal Bond in seconds, try and play on the phone |
| 2026-12-25 | 1.8.1: waits for the slower picture service instead of stopping |
| 2026-12-25 | 1.8.0: painted 3D, pictures that switch service, start without sign-in, new first page, notifications |
| 2026-12-24 | 1.7.0: picture, 3D model, in the game, with a choice at each step; make again with changed words |
| 2026-12-24 | 1.6.1: Continue with Hugging Face, for more free pictures, sounds and 3D |
| 2026-12-24 | 1.6.0: GitHub without copying a key, free pictures, sounds and 3D shapes on the website, one-tap paste for other keys |
| 2026-12-24 | 1.5.0: Continue with Google, keys found and saved by themselves, one prompt box that asks questions, Documents tab, lessons from the reference video |
| 2026-12-24 | 1.4.0: free agent for game dev, design and documentation without Claude, from the website and the Windows app |
| 2026-12-20 | Free agent runs only here, with one key for every project |
| 2026-12-19 | Free agent started, answered and approved inside the app |
| 2026-12-19 | Free agent on GitHub |
| 2026-12-19 | 1.3.0: the Windows app has the agent and free AIs that switch by themselves |
| 2026-12-19 | Claude version: agent jobs. Windows app and website did not have them yet |
| 2026-12-19 | Every active project got `CLAUDE.md` and `STATUS.md`; list of repositories added here |
| 2026-12-19 | 1.2.0: ElevenLabs sign-in, public website, this file |
| 2026-12-19 | 1.1.0: Windows app connects to Tripo and Hugging Face by itself |
| 2026-12-19 | 1.0.0: first Windows app and website package |
