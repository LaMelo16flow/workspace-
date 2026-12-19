# My workplace

A personal workplace app that runs in the browser and is built for phones first.

Two main areas: **Chats** (a general chat plus one per project) and **Workspace** (a page per project with Overview, Tasks, Notes, Assets and Chat). The folder map is in [AGENTS.md](AGENTS.md).

- **Tasks:** due dates, projects, important marks, late / today / coming up groups
- **Notes:** titled notes, pinned notes, notes per project
- **Projects:** status, next step, link and task progress
- **Chats:** one per project plus a general one; any message can become a task
- **Assets:** preview 3D models (GLB, glTF, FBX, OBJ, with animations), images, textures, videos (MP4, WebM, MOV) and sounds
- **Create:** ElevenLabs makes picture choices and sounds (effects, music, voice lines); the picture you choose becomes a 3D model in Tripo. Nothing is spent without a tap that shows the cost
- **To review:** everything new waits there until it is approved for a project
- **Claude:** can suggest pictures and sounds (they wait for a tap), answers in Chats, add and update tasks and notes, and review a picture or model view (only in the Claude artifact)
- **Search** across everything, **undo** after deleting, and **backup / restore** as text

## Run it

The app is `index.html` plus `src/viewer3d.js` (3D preview) and `vendor/three-bundle.js` (three.js 0.172.0 and its loaders). Put the folder on any static host; there is nothing to build.

To rebuild the 3D library: copy `vendor/entry.js` and `vendor/build.js` to a folder, run `npm i three@0.172.0 esbuild@0.21.5`, then `node build.js three-bundle.js`.

## Windows app

Open the artifact in the Claude desktop app and press **Install on this PC** (or **Install as app** in the artifact's menu). It gets its own window and icon, and keeps the same data and connectors.

## Releases: Windows and website

`.github/workflows/release.yml` builds both on GitHub, with no PC needed. Raise the version in `desktop/package.json` and update `main`; the Releases page then gets:

- `My-workplace-Setup.exe`: installs the Windows app
- `My-workplace-Portable.exe`: runs without installing
- `My-workplace-Website.zip`: the website, ready for any web host

The standalone Windows build supports a secure local API-key vault, direct Anthropic chat with local task/note tools, direct ElevenLabs voice-line generation, and direct Tripo character animation. The Tripo workflow uploads a selected image, generates a P2 model with a 5,000-face limit, checks riggability, requires a biped, applies a Mixamo-compatible rig, retargets `preset:walk`, and saves the finished GLB directly into the selected project's Assets. Live stage and percentage updates appear in the Assets generation panel while it runs. Generated pictures, sounds and models are assigned directly to the selected project; if no project is selected, they wait in To review. Videos can be added to a project and previewed in the app (MP4, WebM, MOV); video generation itself is not connected to a provider yet. The Tripo key remains in Electron's encrypted key vault. The browser/Netlify build continues to use the existing connector workflow and does not receive provider secrets. Each copy keeps its data on its own computer or browser; use **Backup** to move it.

## Where the data is saved

- **Published as a Claude artifact:** in the artifact's own online database, so it is the same on every device.
- **Anywhere else:** in that browser's local storage only. Use **Backup** to copy the data out and restore it elsewhere.

- **3D model files:** always kept in the browser of the device that added them.

No personal data is stored in this repository.

## Connectors

Creating assets only works in the Claude artifact, with these connectors in the owner's Claude account, named exactly: `Tripo3d MCP`, `ElevenLabs` and `Tripo Helper`. The helper is `helper/index.mjs`; it passes files along because the page cannot reach other websites, and it accepts only Tripo and ElevenLabs addresses.

## Adding teammates later

The app is for one person today. Going multi-user on your own hosting needs accounts and a shared database. All reads and writes go through the `store` object in `index.html`, so that is the part to replace.

## Credits

The layout and folder structure are inspired by [Mr. Mak Workspace](https://github.com/witnesstodark/mr-mak-workspace); no code or artwork was copied. The 3D viewer uses three.js (MIT) and the Draco decoder (Apache 2.0).

## Reference workflow

The target experience for the next stages is documented in [docs/reference-workflow.md](docs/reference-workflow.md). It maps the video’s verified chapter outline and Mr. Mak’s documented local-workspace pattern into a phased plan for local agent sessions, project context, skills, MCP integrations and an optional phone companion.

## Standalone provider setup

In the Windows app, open **AI Settings** and save your own Anthropic, Tripo and ElevenLabs API keys. The Windows app stores keys encrypted using Electron `safeStorage`; keys are not placed in the renderer, source files, or installer. Anthropic chat uses the saved key and the app's local task/note tools. ElevenLabs voice-line generation uses the saved key directly in the Windows app. Tripo supports direct image-to-model generation followed by biped rigging and `preset:walk` retargeting in the Windows app. The browser build continues to use the connector workflow. Do not put private keys in the website build or commit them to GitHub.
