# Reference video workflow

Reference: [This Is How I Actually Make Games With AI – My Setup](https://www.youtube.com/watch?v=czsNiALTgWQ), Stefan 3D AI.

## Verified video outline

The published chapter list is:

- 00:00 — How I make games with AI
- 00:34 — From chats to a local workspace
- 03:33 — Workspace and installation
- 06:30 — Daily workflow
- 09:10 — Subscriptions and costs
- 12:30 — Free MCPs and tools
- 15:50 — Closing

The video description says the creator's setup keeps project context in one local workspace, uses a skills system, and connects Blender, Unity, Godot and Unreal through MCP tools.

## Product direction for My workplace

The goal is a local-first game-development workspace, not a hosted SaaS chat clone.

### Core areas

1. **Chats** — multiple agent conversations, each associated with a local project folder; retain conversation history and make active/running state visible.
2. **Workspace** — project hub with overview, tasks, notes, research, prompts, images, videos, 3D assets and generated reports.
3. **Files** — browse the local workspace and project folders; preview common text, image, audio, video and 3D formats.
4. **Skills** — reusable, project-local instructions for planning, asset creation, animation, level design, UI, VFX, audio, QA and release.
5. **MCP connections** — show configured local tools and connection status; provide setup guidance for Blender, Unity, Godot and Unreal. Do not imply an MCP server is connected until it has been detected and tested.
6. **Settings** — provider configuration, model preferences, local paths, privacy and cost visibility.
7. **Phone companion (later phase)** — optional secure access to the desktop workspace; never expose a local agent or filesystem directly to the public internet.

### Daily game-development loop

1. Select a project and read its brief, decisions and current status.
2. Start or resume an agent chat in that project's folder.
3. Ask the agent to plan or execute a small, reviewable task.
4. Use the relevant skill and connected MCP tool when available.
5. Keep generated files in the project or workspace, with a visible activity record.
6. Review images, video, audio and 3D outputs in the app.
7. Accept or reject deliverables; update the project notes and next tasks.

### Implementation principles

- Keep project content and credentials on the user's computer by default.
- Store API credentials only in the desktop secure-storage layer; never in renderer localStorage, source control or project exports.
- Treat API-provider generation and subscription-backed CLI agents as different connection types.
- Add real CLI process management and terminal/conversation views before describing Chats as native Codex or Claude Code sessions.
- Add MCP discovery, connection tests and explicit per-tool permissions before advertising direct engine control.
- Keep generated assets visible in the project as they are created; do not require users to manually download each result just to review progress.
- Preserve the existing task, note, project, asset and 3D-preview flows during the transition.

## Scope and evidence

This document is based on the video's published description and chapter list and the public Mr. Mak Workspace repository documentation. The full caption transcript and timestamped video frames were not retrievable during this review. Visual details such as exact spacing, colors, iconography and transitions should be calibrated against user-provided screenshots or a locally accessible video before claiming a pixel-accurate recreation.

## Phased delivery

- **Phase 1 — Foundation:** project-aware local workspace, reliable asset previews, clear activity/progress and persistent local project context.
- **Phase 2 — Agent sessions:** real local CLI sessions, multiple chats, history, terminal/conversation switching, stop/resume and permission prompts.
- **Phase 3 — Skills and MCP:** local skill browser, MCP configuration/status and tested Blender/Unity/Godot/Unreal integrations.
- **Phase 4 — Production workflow:** research/report cards, handoffs, review/approval, cost visibility and project activity timeline.
- **Phase 5 — Optional companion:** authenticated phone access over a private network connection.
