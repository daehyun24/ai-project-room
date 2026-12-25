# Changelog

## 1.1.3 (package v20) — 2026-12-25

- Changing a task's status no longer also fires a duplicate request
  that fails with a 404 error toast.
- Tasks from older backups or trash restores that were assigned to
  Mistral are converted to Claude on import/restore instead of
  getting stuck in "in progress" when run.
- Pressing Enter while composing Korean (IME) text in chat and other
  inputs no longer sends or submits early.
- English mode: remaining untranslated server errors, CLI/Figma
  connect chips, and card-back labels are now translated; the Docs
  tab no longer reads "Doc".
- Creating a project whose name collides (case-insensitively) with an
  existing folder on disk now picks a suffixed slug instead of
  reusing that folder.

## 1.1.2 (package v19) — 2026-12-25

- Fixed English mode freezing the browser tab in an infinite
  re-translation loop (the English-default package froze on first load).
- Fixed review approve / request-changes and task search returning
  HTTP 500, and request-changes re-running with the wrong task.
- ChatGPT runs no longer fail for users who have not linked Figma;
  `@Global` rules editing now works for ChatGPT too.
- Imported backups can no longer inject script via a crafted message
  `agent` field; record files are protected from rename/delete
  (case-insensitively), and trash restore conflicts are reported
  instead of silently corrupting folders.
- A second instance on the same port no longer runs reviews or writes
  state; corrupted `state.json` recovery no longer destroys the `.bak`
  backup, malformed state falls back safely, and Korean project slugs
  (and their documents) survive restarts.
- Chat history is returned per project, so busy projects no longer
  hide other projects' conversations; cancelling the request-changes
  prompt no longer sends it; fast document switching no longer locks
  the editor read-only; English review-pending tasks resume after a
  server restart; a malformed URL no longer crashes the server.
- Linux: CLI connect no longer claims a terminal opened on headless
  systems, and `xfce4-terminal` uses the correct argument form.

## 1.1.1 (package v18) — 2026-12-25

- The ☰ menu "Sponsor" item now opens the GitHub Sponsors page
  (https://github.com/sponsors/daehyun24) instead of a "coming soon"
  toast.
- Fixed the Figma design tab staying blank on refresh when no Figma
  file is linked; the empty state (with the link form) now renders.
- macOS/Linux: CLI connect buttons use each vendor's official
  `install.sh` in a terminal (with the command shown as a fallback if
  no terminal can be opened), Figma auth opens a terminal the same
  way, `--open` works, the Windows-only autostart menu item is
  hidden, and the Codex `windows.sandbox` option is only passed on
  Windows.

## 1.1.0 (package v17) — 2026-12-25

- English mode now covers agent prompts/replies, server errors, dialogs,
  toasts, modals, and the full manual; dates follow the selected language.
- Project backups include task cards and chat; backup zips can be imported
  back as a project from the menu.
- Task cards: status-tinted glass, owner/reviewer avatar chips, elapsed
  run time, and buttons that wrap instead of overflowing in English.
- Run time limits are per task kind (design/research 15 min, docs/review
  10 min, chat 10 min) with a per-task override when creating a task.
- Trash can be emptied or items deleted forever; restoring a project
  brings back its original name, tasks, and chat.
- Packages can set the first-run language via `default-lang.json`
  (English-default and Korean-default builds from the same code); the
  Korean-default build seeds a Korean sample project, starter tasks,
  `brief.md` / `rules.md` templates, and default user name.
- README documents the Windows-only package and the macOS/Linux
  `node server.mjs` source route.

## 1.0.0 (package v16) — 2026-12-25

- First-run seed is now a neutral English "Sample Project" with three
  starter tasks, instead of the developer's personal project. The
  default user name is "You" (existing `data/` keeps its saved name),
  and newly created `brief.md` / `rules.md` templates are in English.
  Existing project files are never overwritten.
- Version is now shown in the ☰ menu ("Version & status"), reported by
  `/api/status` and `/api/state`, and printed in the server startup log.
- Fresh Windows package built from the current code (renamed launcher
  `1-start-paneldesk.bat`, English + Korean READMEs, LICENSE included).

Earlier packages (v2–v15) predate version numbering and are not listed.
