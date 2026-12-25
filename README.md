# My workplace

A personal workplace app that runs in the browser and is built for phones first.

Two main areas: **Chats** (a general chat plus one per project) and **Workspace** (a page per project with Overview, Tasks, Notes, Assets and Chat). The folder map is in [AGENTS.md](AGENTS.md).

- **Tasks:** due dates, projects, important marks, late / today / coming up groups
- **Notes:** titled notes, pinned notes, notes per project
- **Projects:** status, next step, link and task progress
- **Chats:** one per project plus a general one; any message can become a task
- **Assets:** preview 3D models (GLB, glTF, FBX, OBJ, with animations), images and textures (flat, tiled, on a sphere or cube)
- **Create:** ElevenLabs makes picture choices and sounds (effects, music, voice lines); the picture you choose becomes a 3D model in Tripo. Nothing is spent without a tap that shows the cost
- **To review:** everything new waits there until it is approved for a project
- **Claude:** can suggest pictures and sounds (they wait for a tap), answers in Chats, add and update tasks and notes, and review a picture or model view (only in the Claude artifact)
- **Agent:** give Claude a job for any project from Chats. It works in the background on GitHub and writes the result back here (in the Claude artifact; in the Windows app the answer stays in the Claude chat)
- **Free AI (Windows app):** answers in Chats with free models from OpenRouter and switches when one is busy
- **Search** across everything, **undo** after deleting, and **backup / restore** as text

## Run it

The app is `index.html` plus `src/viewer3d.js` (3D preview) and `vendor/three-bundle.js` (three.js 0.172.0 and its loaders). Put the folder on any static host; there is nothing to build.

To rebuild the 3D library: copy `vendor/entry.js` and `vendor/build.js` to a folder, run `npm i three@0.172.0 esbuild@0.21.5`, then `node build.js three-bundle.js`.

## Website

Public at https://lamelodev-my-workplace.static.hf.space, a Hugging Face Space made with `website/build.js`. It opens empty for everyone, and what you add stays in your own browser. It does not update by itself after a change here.

## Windows app

Open the artifact in the Claude desktop app and press **Install on this PC** (or **Install as app** in the artifact's menu). It gets its own window and icon, and keeps the same data and connectors.

## Releases: Windows and website

`.github/workflows/release.yml` builds both on GitHub, with no PC needed. Raise the version in `desktop/package.json` and update `main`; the Releases page then gets:

- `My-workplace-Setup.exe`: installs the Windows app
- `My-workplace-Portable.exe`: runs without installing
- `My-workplace-Website.zip`: the website, ready for any web host

These versions work without a Claude account. Each keeps its data on its own computer or browser; use **Backup** to move it.

### Connections in the Windows app

The app connects to the AI services itself; no connector or helper is needed. Press **Connections** and sign in once to each:

- **Free AI (OpenRouter)** answers in Chats and reviews pictures. Only free models are used. They may keep what they are sent
- **Hugging Face** draws the pictures to choose from
- **Tripo** turns the chosen picture into 3D
- **ElevenLabs** makes sounds, music and voice lines, and pictures when Hugging Face is not connected. Its sign-in reads `website/oauth-client.json` from the public website, so that page must stay online

Sign-ins are kept encrypted on that PC and renew by themselves. No key or password is in this repository. The website cannot sign in to these services.

`.mcp.json` lists the same three services for Claude Code, so a session opened on this repository offers to connect to them.

## Where the data is saved

- **Published as a Claude artifact:** in the artifact's own online database, so it is the same on every device.
- **Anywhere else:** in that browser's local storage only. Use **Backup** to copy the data out and restore it elsewhere.

- **3D models and sounds you add:** in the Claude version also saved online (up to 10 MB each, about 55 MB in all). Larger files, and everything elsewhere, stay on the device that added them.

No personal data is stored in this repository.

## Free agent on GitHub

Free AIs do three kinds of work in your projects: **game dev** (code), **design** (concept pictures, a screen mockup and a design document) and **documentation**. They follow guides from Mr. Mak Workspace (`agent/skills/`). Each change waits for your approval.

Start a job from the website or the Windows app (write in the box on Workspace, after **Connect**: Continue with Google, then Continue with GitHub), from My workplace in Claude, or with a new issue here (**Job for the free agent**). It runs here with this repository's keys. Only the owner can start it. Issues here are public.

Keys, saved once under Settings → Secrets and variables → Actions: `NVIDIA_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, or `CLOUDFLARE_API_TOKEN` with `CLOUDFLARE_ACCOUNT_ID`. It switches between all that are there. Also save `AGENT_GITHUB_TOKEN` (your GitHub key) so changes and pictures can wait on a branch for approval, and optionally `HF_TOKEN` for more free pictures.

## Connectors

Creating assets only works in the Claude artifact, with these connectors in the owner's Claude account, named exactly: `Tripo3d MCP`, `ElevenLabs` and `Tripo Helper`. The helper is `helper/index.mjs`; it passes files along because the page cannot reach other websites, and it accepts only Tripo and ElevenLabs addresses.

## Adding teammates later

The app is for one person today. Going multi-user on your own hosting needs accounts and a shared database. All reads and writes go through the `store` object in `index.html`, so that is the part to replace.

## Credits

The layout and folder structure are inspired by [Mr. Mak Workspace](https://github.com/witnesstodark/mr-mak-workspace); no code or artwork was copied. The 3D viewer uses three.js (MIT) and the Draco decoder (Apache 2.0).
