# Agent Coordination Notice

Multiple agents may be working on this repo simultaneously via git worktrees.

If a build fails or an error occurs in a file that you did not edit, do not attempt to fix it. Wait and rebuild; it is likely another agent is working on that file right now.

Each agent owns a specific set of files. Stay within your file boundaries. Do not edit files outside your designated scope.

## Agent File Ownership

- Agent 1 (Infrastructure): .gitignore, README.md, CLAUDE.MD, AGENTS.MD
- Agent 2 (Backend): all files under backend/
- Agent 3 (Frontend Core): frontend/src/types/, frontend/src/store/, frontend/src/api/, frontend/src/App.tsx, frontend/src/main.tsx, frontend/index.html, frontend/package.json, frontend/tsconfig.json, frontend/vite.config.ts, frontend/src/components/Whiteboard/, frontend/src/components/common/, frontend/src/styles/index.css, frontend/src/styles/Whiteboard.module.css
- Agent 4 (Frontend UI Panels): frontend/src/components/LyricBank/, frontend/src/components/Toolbar/, frontend/src/components/UploadSong/, frontend/src/styles/LyricBank.module.css, frontend/src/styles/Toolbar.module.css
