# Changelog

## 1.2.1 (package v23) — 2026-12-27

- Cancel pending reviews and revisions when the reviewer changes or is removed.
- Protect running and queued tasks from edits through both cards and chat commands.
- Restore reply links when importing backups or recovering projects from trash.
- Reject runs for disabled agents and clear stale queue indicators.
- Click a task card's long description to expand it inline; flipped cards
  show full-height result and review sections for readability.

## 1.2.0 (package v22) — 2026-12-26

- English-default (`-en`) and Korean-default (`-ko`) packages are
  separate downloads again; they differ only in `default-lang.json`,
  which sets the first-run UI, seed project, and agent language.
  Switching language in the ☰ menu is remembered and does not
  rewrite existing data.

- Agents can reply too, including to the user's messages. Recent
  chat messages are tagged `[m1]`, `[m2]`, … in the agent
  prompt; a `[[reply: m3]]` line quotes that message in the
  agent's reply (bare `[[reply]]` targets the message that
  triggered the run). The line is stripped from chat, examples
  in code blocks/quotes do not run, and agents cannot quote
  their own or system messages.

- New chat messages sent while an agent is working are now delivered
  live instead of being dropped with an "already running" notice.
  Headless CLIs fix their prompt at spawn, so the server appends the
  message to a per-agent live-delivery file in the project folder and
  the prompt tells the agent to re-check it before each major step
  and before its final answer, with newer messages overriding
  earlier instructions. The agent confirms incorporation with a
  stripped `[[steering-ack: N]]` line; anything unconfirmed is
  automatically run as a priority follow-up the moment the current
  run finishes, so a mid-run correction is never lost. A toast
  confirms live delivery (or queueing when the agent is busy in
  another project, which now queues instead of dropping). Queued
  chat/chain runs also refresh their history snapshot when they
  start instead of using the stale snapshot from queueing time.

- Chat messages can now be replied to. **Reply** under an
  agent's message quotes it above the input (cancel with × or
  Esc); it goes to that agent only even without a mention, the
  quote shows above the sent bubble, and clicking it jumps to
  (and highlights) the original. The user's own messages have
  no Reply button. Replies are stored with the message, survive
  backup export/import and trash restore, and agents see them
  in the chat history and in the reply instruction. (The ✓/♥
  reaction buttons added earlier in this cycle were removed
  again; old reaction data is kept in state but no longer
  shown or applied.) Chat spacing was tightened: the Reply
  button sits closer under the bubble and the vertical gap
  between messages is smaller.

- The Web (HTML) tab's **Open in new tab** link now uses the
  same glass button design as the Design tab's
  **Open in Figma** button instead of a plain text link.

- The Web (HTML) tab can now zoom the website: **− / % / +**
  buttons in the toolbar scale the preview from 25% to 300%
  (click the percentage to return to 100%, or use Ctrl+ +/−/0
  with focus outside the preview). The zoom level is remembered
  and kept across auto-refreshes and file/dev-server switches.

- Agents no longer fail with permission "auto-denied" errors (e.g.
  Gemini's "a tool required the \"command\" permission …
  auto-denied" with no output). Headless runs cannot show an approval
  window, so all four agents now run with per-run automatic tool
  approval: Gemini `--dangerously-skip-permissions`, Claude
  `bypassPermissions` (previously `acceptEdits`, which auto-denied
  shell commands, web lookups and non-Figma MCP tools), Grok
  `--always-approve` (already), and ChatGPT approval mode for every
  registered MCP server instead of only Figma, plus network access
  inside its workspace-write sandbox so install/download commands
  work. Explicit deny rules in the user's CLI settings still apply,
  and a remaining permission denial now shows a clear explanation
  instead of the raw CLI output. Agent prompts allow shell commands
  inside the project folder for all four agents.

- Opening a project now starts the chat scrolled to the latest
  message at the bottom, including after a server restart or
  returning from Home, instead of leaving it at the top. While
  scrolled up reading, new messages still keep your position.

- System notices (toasts) moved from the bottom corner to the
  center of the top header row, on the same line as the project
  name, so they no longer cover the board/chat corner. They do
  not block clicks, long notices wrap within the header width,
  and a new notice resets the hide timer instead of being cut
  short by the previous one.

- `brief.md` is now an ordinary document: it can be deleted (to
  Trash) or renamed like any other document, and deleting it does
  not recreate it — it is only seeded when a project is created.
  Having no documents at all is fine: the Docs tab shows
  "No documents", locks the editor, and autosave cannot resurrect
  a deleted document; agents are told there is no brief and work
  without it. Rules and record files stay protected. Header
  search no longer returns `brief.md` twice.

- Agents can now edit existing task cards, not just create them:
  `[[task-edit: Existing title | title: ... | owner: ... |
  reviewer: ... | kind: ... | status: ... | desc: ...]]` in a
  reply changes only the fields given (`reviewer: none` clears
  the reviewer). Cards are identified by their exact current
  title; ambiguous or unknown titles, unknown owners/reviewers/
  kinds/statuses, and title collisions change nothing and are
  reported in chat. Editing does not run the card, except moving
  it to Review starts a review; a running or queued card's
  status cannot be changed. Creation and editing share the
  five-lines-per-reply cap.

- The task-card **Duplicate** button and its API are gone. In its
  place, an **Edit** button on the same row as Delete opens an
  editor for title, description, kind, owner, and reviewer
  (status stays on the card). Renaming a card to a title another
  card already has is rejected, so agents can always identify
  cards by title.

- New **Web (HTML)** tab between Docs and Rules: websites agents
  build show live in the center. HTML files such as `index.html`
  in the project folder are picked up automatically (root
  `index.html` first), served from the project folder, and the
  preview auto-refreshes whenever web files change; another HTML
  file can be picked from the dropdown. A dev-server URL (e.g.
  `http://localhost:5173`) can be connected instead and is
  remembered per project. Agents are told to use relative asset
  paths and to report the dev-server URL when a build is needed.
  Tab shortcuts are now Ctrl+1–5. Follow-up fixes after a live
  build simulation: the preview runs on the opposite loopback
  host with `allow-same-origin`, so localStorage, relative JSON
  fetches, ES modules, and SPA history routing work while the
  previewed site still cannot reach the Paneldesk page itself;
  absolute asset paths (`/style.css`, `/assets/...`) are
  rewritten to the project folder; folder links redirect to a
  trailing slash; SPA routes fall back to the nearest
  `index.html`; document edits no longer trigger a preview
  reload; reloads wait for writes to settle and keep the page
  and scroll position being viewed; media seeking (Range) is
  supported; a dev-server address without a scheme
  (`localhost:5173`) connects too. The empty-state message no
  longer overlaps itself (it was laid out as a flex row).

- Agents can now create task-board cards themselves: when asked to
  plan or break work into tasks (or a concrete follow-up is clearly
  needed), an agent adds cards to the board in To do with an owner,
  reviewer, kind, and description (`[[task: ...]]` in its reply,
  stripped from chat, at most five per reply). Cards are not run
  automatically, and titles already on the board are not duplicated;
  the current board is included in each agent prompt. Card backs no
  longer stretch the card: the back matches the front height and
  long result/review content scrolls inside it.

- Task cards decluttered: the kind/status/owner/reviewer chips are
  replaced by one quiet owner → reviewer line (elapsed/queued shows
  only while running), edit/delete are borderless, descriptions
  clamp to two lines, and the review box on the card back is neutral
  instead of pink.

- Task review no longer asks you to choose: the reviewer decides on
  its own. A pass moves the task straight to Done; needs-changes
  automatically re-runs the owner with the review feedback and reviews
  again (up to 3 automatic revisions, then the task stays in Review).
  The **Approve** / **Request changes** card buttons and their API are
  gone. Tasks already sitting in Review are resolved from their stored
  verdict on restart/import/restore, and moving a task to Review
  manually starts a fresh review.

- Task board now lists In progress, Review, To do, then Done, newest
  first within each status. The approval box is reorganized with a
  pending/approved summary and sections, newest pending items first.

- Language switching moved from the header EN / 한국어 button into
  the ☰ menu (**Switch language**); the header button is gone.

- Agents can now submit items for your approval, like a sign-off
  desk: when a concrete proposal only needs your approval to
  proceed, the agent puts `[[approve: ...]]` in its reply and the
  server adds it, phrased as a yes/no question ("May I …?"),
  to the approval box under the approval icon button
  at the right of the Design/Docs/Rules/Records tabs, one item per
  line. The icon stays muted when nothing is waiting and turns amber
  with a badge when items await approval. Approvals are per project
  and never shared across projects (badge counts items awaiting
  approval in the current project; no jump-to-project button), and
  each item can be deleted individually with its × button. Pressing **Approve** stamps
  the item, logs it in Decisions, and re-runs the submitting agent
  so it knows and continues (queued if busy; if off, the approval
  status is in its next prompt). Questions needing an answer are
  asked in chat, not submitted. The approval box uses the same
  card/bubble styling as the task board and chat, on the same dark
  panel background as the rest of the app, and leaves no system
  message in chat; old notification system messages are dropped on
  load.

- Removed the project picker and new-project box from the top-left of
  the project screen; switching and creating projects happens on Home.

- The agent panel can now be collapsed: **Collapse** next to the Agents
  heading shrinks the card list to a one-line status strip so the chat
  area gets taller. Expand (or click the strip) to reopen; the state is
  remembered across reloads.

- Agents now receive the project's document list with current titles
  (first `# heading`), and ChatGPT/Grok may use shell commands inside
  the project folder to read files. This fixes agents saying they
  cannot read an existing document title when asked to change it.
  Explicit file-rename requests are executed by the server, so agents
  without shell access can rename document files too.
- The document picker now shows "Title — path" (the first `# heading`)
  instead of the file name alone, and refreshes when an agent changes a
  title, so title edits are visible without renaming the file.

- Agents can talk to each other: a reply that mentions another agent
  with `@Name` runs that agent, up to 6 follow-up runs per user
  message. Toggle under ☰ menu → agent-to-agent chat on/off.
- `@Stop` in chat (or in an agent reply) cancels the running
  agent-to-agent chain and clears queued chain runs.
- ChatGPT Figma connection now enables automatic Figma MCP tool
  approval for headless Codex runs, so Figma tools are no longer
  blocked waiting for an approval window that cannot appear.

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
