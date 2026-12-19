# My workplace

A personal workplace app that runs in the browser and is built for phones first.

- **Tasks:** due dates, projects, important marks, late / today / coming up groups
- **Notes:** titled notes, pinned notes, notes per project
- **Projects:** status, next step, link and task progress
- **Messages:** one thread per project plus a general one; any message can become a task
- **Search** across everything, **undo** after deleting, and **backup / restore** as text

## Run it

The whole app is `index.html`. There is nothing to install or build: open the file in a browser, or put it on any static host.

## Where the data is saved

- **Published as a Claude artifact:** in the artifact's own online database, so it is the same on every device.
- **Anywhere else:** in that browser's local storage only. Use **Backup** to copy the data out and restore it elsewhere.

No personal data is stored in this repository.

## Adding teammates later

The app is for one person today. Going multi-user on your own hosting needs accounts and a shared database. All reads and writes go through the `store` object in `index.html`, so that is the part to replace.
