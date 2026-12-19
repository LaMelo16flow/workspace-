# My workplace

This repository holds a phone-first workplace app and the working context for its owner's projects.
**Start with [STATUS.md](STATUS.md).** It says what is done, tested and next. Trust it and check again only what the new task changes.
Before working on a project, read `context/` and that project's README.

## Rules

- After any change, update `STATUS.md` in the same commit: date, what is done, what is next, and one line of history.
- If something needed is missing or unclear, ask. Do not invent it.
- Check `processes/` for an existing way of working and `knowledge/` for earlier decisions.
- Keep each project's code in its own repository. This one holds briefs, references and results.
- Never commit passwords, keys, customer data or personal details.

## Map

| Folder | What goes in it |
|---|---|
| `STATUS.md` | Summary of what was done and what is next |
| `index.html`, `src/`, `vendor/` | The app, the 3D viewer and the 3D library |
| `desktop/`, `website/`, `helper/` | The Windows app, the public website and the file helper |
| `projects/` | One folder per project, with its brief |
| `workspace/` | Finished results to review, in folders named `YYYY-MM-DD_name` |
| `context/` | Goals and working preferences |
| `knowledge/` | Lessons and decisions worth keeping |
| `processes/` | Steps for work that repeats |
| `inbox/` | New references that are not sorted yet |
