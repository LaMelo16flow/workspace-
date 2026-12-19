# Online deployment plan

This repository is a static browser application. Netlify can publish the current browser build directly from this branch.

## Netlify build settings

- Build command: leave empty
- Publish directory: `.`
- Configuration: `netlify.toml` in the repository root
- Branch for review: `feature/standalone-ai-connections`
- Production branch: `main` (do not switch production to the feature branch)

The repository config adds baseline response headers and avoids long caching of the HTML entry point. Static assets under `vendor/` can be cached for one week.

## Important browser limitations

The current browser app stores its workspace data in that browser's local storage. It does not yet provide user accounts or cross-device synchronization. Users must use Backup/Restore to move data between browsers or devices.

The secure API-key vault, direct Anthropic requests and direct ElevenLabs voice-line generation are implemented for the Windows Electron build only. Do not add provider secrets to browser JavaScript, Netlify build variables that are exposed to the client, or committed files. An online AI experience requires authenticated server-side functions, per-user authorization, rate limits, usage controls and secret storage before it can safely be enabled.

Local CLI agents and local MCP servers (for example Blender, Unity, Godot or Unreal integrations) cannot run inside a static hosted page. They require a separately installed local companion service or a secured hosted agent runtime. Do not present these as available in the online build until that service exists and has been tested.

## Release gate

Before merging this branch into `main`:

1. Confirm the Netlify deploy preview builds and loads.
2. Test navigation, project/task/note flows, search, backup/restore and 3D previews in a clean browser.
3. Verify that the website does not expose or persist provider API keys.
4. Test mobile layout and keyboard accessibility.
5. Test Windows-only provider features separately in the Electron build.
6. Review the preview URL and approve the production merge.

A successful static deploy is not evidence that cloud accounts, synchronized data, hosted AI or local agent/MCP execution are implemented.
