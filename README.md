# My workplace

A personal workplace app that runs in the browser and is built for phones first.

Two main areas: **Chats** (a general chat plus one per project) and **Workspace** (a page per project with Overview, Tasks, Notes, Assets and Chat). The folder map is in [AGENTS.md](AGENTS.md).

- **Tasks:** due dates, projects, important marks, late / today / coming up groups
- **Notes:** titled notes, pinned notes, notes per project
- **Projects:** status, next step, link and task progress
- **Chats:** one per project plus a general one; any message can become a task
- **Assets:** preview 3D models (GLB, glTF, FBX, OBJ, with animations), images and textures (flat, tiled, on a sphere or cube)
- **Claude:** answers in Chats, add and update tasks and notes, and review a picture or model view (only in the Claude artifact)
- **Search** across everything, **undo** after deleting, and **backup / restore** as text

## Run it

The app is `index.html` plus `src/viewer3d.js` (3D preview) and `vendor/three-bundle.js` (three.js 0.172.0 and its loaders). Put the folder on any static host; there is nothing to build.

To rebuild the 3D library: copy `vendor/entry.js` and `vendor/build.js` to a folder, run `npm i three@0.172.0 esbuild@0.21.5`, then `node build.js three-bundle.js`.

## Where the data is saved

- **Published as a Claude artifact:** in the artifact's own online database, so it is the same on every device.
- **Anywhere else:** in that browser's local storage only. Use **Backup** to copy the data out and restore it elsewhere.

- **3D model files:** always kept in the browser of the device that added them.

No personal data is stored in this repository.

## Adding teammates later

The app is for one person today. Going multi-user on your own hosting needs accounts and a shared database. All reads and writes go through the `store` object in `index.html`, so that is the part to replace.

## Credits

The layout and folder structure are inspired by [Mr. Mak Workspace](https://github.com/witnesstodark/mr-mak-workspace); no code or artwork was copied. The 3D viewer uses three.js (MIT) and the Draco decoder (Apache 2.0).
