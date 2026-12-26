# AI Paneldesk

Four AI panelists at one desk: ChatGPT, Gemini, Claude, and Grok work in
parallel through their own subscription CLIs, review each other's output,
and wait for your approval.

[한국어 README](README.ko.md)

**Version 1.2.1** (package v23) · See [CHANGELOG.md](CHANGELOG.md).

AI Paneldesk is a local-only workspace for running projects with multiple
AI models. Task board on the left, documents and Figma design in the
center, agent chat on the right. The server runs only on your computer
(127.0.0.1:8340) — no external access, no tunnels. There is no automatic
chatter on their own: agents work when you press Run on a task card or
mention them in chat, and can then hand off to each other by mention
(see Chat and mentions).

The four agents use no API keys. Each one calls the subscription CLI you
are already logged into.

| Agent | CLI | Default role |
| --- | --- | --- |
| ChatGPT | Codex CLI (`codex`) | Supervisor · Design |
| Gemini | Antigravity CLI (`agy`) | Research · Writer |
| Claude | Claude Code CLI (`claude`) | Independent review |
| Grok | Grok Build CLI (`grok`) | Real-time info · Review |

Roles can be changed anytime in the room. Claude Code requires a paid
Claude plan (Pro or above). You don't need all four — switch off the
agents you don't have.

The UI supports Korean and English, including agent replies, dialogs, and
the manual. There are two release packages that differ only in their
first-run language: `-en` starts in English and `-ko` starts in Korean.
Switch anytime under the ☰ menu → **Switch language** and your choice
is remembered.

## Getting started (Windows package)

The downloadable package is **Windows-only**: it bundles Node.js and the
`1-start-paneldesk.bat` launcher, and CLI install/autostart helpers use
Windows terminals.

All registration and settings happen with buttons inside the app. The only
file you run is the one that starts the server the first time.

1. Unzip the package into a writable location such as Desktop or
   Documents, and keep the folder as is. Node.js is bundled — nothing
   else to install.
2. Run `1-start-paneldesk.bat`. Your browser opens at
   http://127.0.0.1:8340. Keep the launcher window open while using it.
   If the server is already running, it just opens the browser.
3. On the home screen, click each AI button under **CLI connect**
   (ChatGPT · Gemini · Grok · Claude).
   - If the CLI is not installed, an install window opens, runs the
     official installer, and continues to login in the same window.
   - If it is already installed, the login window opens directly.
   - Sign in with your own account in the browser. One button registers
     each AI.
4. Install, version, login, and Figma registration status are under the
   ☰ menu → **AI status**.
5. For design work, connect Figma per agent as described below.
6. Restart and shutdown live in the ☰ menu. "Enable Windows autostart"
   in the same menu starts the server at Windows login.

Never type passwords, verification codes, API keys, or tokens into chat
or files. All logins happen in the browser windows the official CLIs open.

### macOS / Linux (from source)

There is no packaged build for macOS/Linux yet. With Node.js 20+ and the
agent CLIs installed and signed in yourself, run from the source folder:

```sh
node server.mjs
```

Then open http://127.0.0.1:8340. The in-app CLI install buttons and
Windows autostart do not apply there; install/sign in to each CLI in your
own terminal first. The UI starts in the package's default language
(English for `-en`, Korean for `-ko`); switch with the
☰ menu → **Switch language**.

## Connecting Figma (once per agent)

A Figma connection made in the ChatGPT web/app cannot be reused by local
programs. For agents to edit a Figma canvas from AI Paneldesk, each CLI
on this computer needs its own Figma MCP connection, once.

1. Open a project, go to the Design tab, and click the **Figma connect**
   chip for each agent. Registration happens and the auth window opens
   right away.
2. Approve access in the window that opens.
   - ChatGPT: a browser approval page opens.
   - Gemini: in the window, `/mcp` → figma → Authenticate
   - Grok: in the window, `/mcps` → select figma → press `i`
   - Claude: in the window, `/mcp` → figma → sign in
3. The chip turns to "Connected" when done. Clicking a registered chip
   again reopens only the auth window. Status can be cached for up to a
   minute; refresh after a short wait if it doesn't change.

For ChatGPT (Codex), connecting also enables automatic approval of
Figma MCP tools (`default_tools_approval_mode = "approve"`), because
Paneldesk runs Codex headless and no approval window can appear during
a run. Clicking an already-registered ChatGPT chip adds or fixes this
setting too. If ChatGPT says Figma tool approval is blocked, click its
Figma chip once more and retry.

To reconnect from scratch, remove the figma MCP in that CLI first
(e.g. `codex mcp remove figma`, `claude mcp remove figma`), then click
the chip again.

## How to use

### Home and projects

- The app opens on the home screen. Project cards show the last message,
  progress, and how many tasks await review. Click to enter; rename and
  delete are on the card.
- Switch or create projects, edit your name, and edit global rules from
  home. The project screen has no project picker or create box on the left.
- The **CLI connect** buttons register each AI: install + login for a
  missing CLI, login window for an installed one.
- Refreshing inside a project stays in that project. Click the logo to
  go home.

### Task board

- Add a task and assign an owner and a reviewer. Status flows
  To do → In progress → Review → Done. The board lists In progress,
  Review, To do, then Done, newest first within each status.
- Pressing Run makes the owner agent actually work in the project
  folder. If the owner is busy, the task queues and starts automatically
  when free. Running or queued tasks cannot be run twice.
- When finished, the task moves to Review and the reviewer checks it
  automatically and decides on its own: a pass moves the task straight
  to Done, and needs-changes automatically re-runs the owner with the
  review feedback and reviews again (up to 3 automatic revisions; if it
  still needs changes it stays in Review). You never choose
  approve/request-changes in between. If the reviewer is busy or off,
  it retries later.
- Agents can create and edit task cards too: ask one to plan or
  break work into tasks and it adds cards to the board in To do,
  with an owner and reviewer (`[[task: ...]]` in its reply,
  stripped from chat). Cards are not run automatically, and cards
  already on the board are not duplicated. An agent can also edit
  an existing card by its current title (`[[task-edit: ...]]`):
  title, description, owner, reviewer, kind, and status change
  only where specified; moving a card to Review starts a review,
  and a running or queued card's status cannot be changed.
- Cards show just one owner → reviewer line (no kind/status chips).
  Click a card to flip it and see the result and review summary;
  long content scrolls inside the card back without stretching
  the card.
- The card's **Edit** button (same row as Delete) changes title,
  description, kind, owner, and reviewer. Delete and manual status
  changes are supported. Changing
  the status of a queued task removes it from the queue; moving a task
  to Review manually starts a fresh review.

### Chat and mentions

- Opening a project (including after a server restart) starts the
  chat scrolled to the latest message at the bottom. While you are
  scrolled up reading, new messages keep your position.
- A message with no mention broadcasts to every enabled agent. They
  answer simultaneously, each seeing only the history before its own
  reply.
- Sending a new chat message while an agent is working delivers it
  live (a toast confirms delivery): the agent re-checks for new
  messages at each step and incorporates them mid-run, and anything
  it did not confirm incorporating is automatically run right after
  it finishes — no need to wait and resend. If it is busy in another
  project, the message queues and runs when free.
- **Reply** under an agent's message quotes it (cancel with the ×
  above the input or Esc). It goes to that agent only, even
  without a mention; the quoted original shows above your bubble
  and clicking it jumps to the original. Your own messages have
  no Reply button. Agents can reply (quote) too, including to
  your messages: recent messages are tagged `[m1]`, `[m2]`, …
  in their prompt, and a `[[reply: m3]]` line in an agent reply
  is stripped and shown as a quote above its bubble (bare
  `[[reply]]` quotes the message that triggered the run).
- `@ChatGPT`, `@Gemini`, `@Claude`, `@Grok` address one agent.
  `@모두` (everyone) also broadcasts. Mentions inside code blocks or
  quotes are treated as examples and not executed.
- Agents can talk to each other: when a reply mentions another agent
  with `@Name`, that agent actually runs and the conversation continues,
  up to 6 follow-up runs per user message. Turn this on or off under
  ☰ menu → **Turn agent-to-agent chat on/off** (on by default).
- Send `@Stop` in chat to stop a running agent-to-agent chain: running
  chain runs are cancelled and queued chain runs are removed. Agents can
  also mention `@Stop` in a reply to stop the chain. Task-card runs are
  not stopped.
- `@Rule` means "edit the project rules (rules.md)"; `@Global` means
  "edit the global rules". Always mention exactly one agent with them,
  e.g. `@Gemini @Rule add a no-casual-speech rule`.
- Agents can submit items for your approval, like a sign-off desk:
  when a concrete proposal only needs your approval to proceed, the
  agent adds it, phrased as a yes/no question ("May I …?",
  "Should I …?"), to the approval box under the approval icon button
  at the right of the Design/Docs/Web (HTML)/Rules/Records tabs by itself, one
  item per line (`[[approve: ...]]` in its reply, stripped from
  chat, with no system message left in chat). The icon stays muted
  when nothing is waiting and turns amber with a badge counting
  items awaiting approval in the current project when there are.
  Approvals are per project and never shared across projects. Use
  the × on an item to delete it individually.
  Pressing **Approve** stamps the item and re-runs the submitting
  agent so it knows and continues (queued if busy; if it is off, it
  sees the approval status in its next prompt). Questions needing an
  answer, information, or an action are asked in chat instead.

### Docs tab

- A WYSIWYG editor for the project's Markdown documents, with a
  "View source" toggle for raw Markdown.
- Autosaves when you stop typing (Ctrl+S also saves). When an agent
  edits a document, the screen updates and highlights the change; if you
  are editing, a reload banner appears instead.
- Create, rename, and delete documents. Deleted documents go to Trash.
  `brief.md` is an ordinary document: it can be deleted or renamed,
  is not recreated after deletion, and having no documents at all
  is fine — the editor just shows "No documents" until you create
  one.
- A document title is its first `# heading`, shown in the document
  picker as "Title — path" and refreshed when an agent changes it.
  Agents receive the
  document list with current titles, so "change the document title"
  edits that heading; explicitly asking to rename the file renames
  it too (except rules/records).
- Documents that could be damaged by conversion (images, nested lists)
  open read-only in the editor with a pointer to source view.

### Web (HTML) tab

- Between Docs and Rules. Websites agents build show here live:
  HTML files such as `index.html` in the project folder are picked
  up automatically and the preview auto-refreshes whenever files
  change. Pick another HTML file from the dropdown.
- Relative paths are safest for CSS/JS/images (absolute paths
  starting with `/` are rewritten to the project folder).
  localStorage, relative JSON fetches, ES modules, and SPA
  navigation work, and auto-refresh keeps the page and scroll
  position you were viewing. Agents are instructed to build
  that way.
- For sites that need a build step or dev server, paste the
  dev-server URL (e.g. `http://localhost:5173`; `localhost:5173`
  also works) and click
  **Connect**. The URL is remembered per project; clear the field
  and connect again to return to file preview.
- Zoom the website with the **− / % / +** buttons (25%–300%).
  Click the percentage to return to 100%; the zoom level is
  remembered and kept across auto-refreshes. With focus outside
  the preview, Ctrl+ +/−/0 works too. **Open in new tab**
  (styled like "Open in Figma") opens the current preview or
  dev server in a new tab.

### Design tab

- Paste a Figma file link (https://www.figma.com/design/...) and connect
  to see the canvas live in the center. "Open in Figma" opens a new tab.
- Running a design task makes the owner agent edit the canvas directly
  through Figma MCP tools. Give design work to one agent at a time to
  avoid edit conflicts.
- If the embed looks empty, check the Figma file's sharing permission
  (anyone with the link can view).

### Rules and records

- The Rules tab edits the project rules (rules.md) with autosave. Global
  rules are edited on the home screen and take top priority in every
  project.
- The Records tab holds Progress, Errors & failures, and Decisions.
  Agents log completed work and errors automatically, one line each;
  only direction-setting instructions go into Decisions. You can also
  edit, save, and refresh them yourself.

### Agent cards

- Click a card to turn an agent on or off. Off agents are excluded from
  broadcasts, mentions, and task runs.
- **Collapse** next to the Agents heading shrinks the card list to a
  one-line status strip so the chat area gets taller. **Expand** or
  clicking the strip reopens it; the collapsed state is remembered.
- Edit the role text and pick a model per agent. Stronger models use
  more of your subscription allowance.
- Usage is checked without calling a model. Claude has no local usage
  command, so check it with `/usage` inside Claude Code.

### Menu (☰) and search

- Restart/shutdown server, AI status, refresh usage, Windows autostart
  on/off, all agents on/off, agent-to-agent chat on/off.
- Project backup: download a zip with the project files, task cards, and
  chat. From home, you pick the project first. **Import project** restores
  a backup zip as a new project.
- Trash: restore deleted documents and projects (original name, tasks,
  and chat included), delete items forever, or empty the trash.
- Keyboard shortcuts, the built-in manual, version & status, and the
  developer's GitHub link.
- Header search covers chat, tasks, and documents (not rules/records).
- System notices (saved, deleted, errors) appear briefly in the center
  of the top header row, on the same line as the project name.
- Shortcuts: Ctrl+1–5 switch tabs, Ctrl+Shift+N new task,
  Ctrl+Shift+H home, Ctrl+S save. Combinations the browser reserves may
  be taken by the browser first.

## Data and updates

Tasks, chat, and project files all live in the `data/` folder. To update,
stop the server and overwrite everything from the new package **except**
`data/` — your records stay intact. Deleting `data/` deletes everything.
Back up with the menu's project backup, or copy the `data/` folder.

## Known limits

- Local, single-user only. It does not defend against other programs on
  the same computer. The packaged build is Windows-only (see above for
  the macOS/Linux source route).
- CLI connect chips show install/registration only. Verify login and
  OAuth validity by actually running an agent.
- The run queue is in memory; restarting the server drops queued runs
  (the task cards remain).
- WYSIWYG conversion can lose some formatting (ordered-list start
  numbers, table alignment, code-fence languages). Check important
  documents in source view.
- Backup zips can take a while for large projects.
- Agent runs consume each subscription's usage limits as-is. When a
  limit is hit, that agent cannot run until it resets.

## Troubleshooting

- Page won't open: check the launcher window is running and the address
  is http://127.0.0.1:8340. If it's off, run
  `1-start-paneldesk.bat` again.
- Port 8340 in use: close the program using that port and retry. If AI
  Paneldesk is already running, the launcher just opens the browser.
- Agent shows not connected: click its button under **CLI connect** on
  the home screen — install through login happens in one flow. Check
  status under ☰ → **AI status**.
- Agent run fails with a login error: click its CLI connect button
  again, finish signing in, then re-run.
- Figma canvas not visible: check the Design tab has a connected Figma
  link and the file allows link viewers.
- Agent says it can't edit Figma: finish the Figma connection steps
  above and confirm the chip says "Connected". Auth is a separate step
  after registration. If ChatGPT says Figma tool approval is blocked,
  click its Figma chip once more (this enables automatic Figma tool
  approval for headless runs) and retry.
- An agent fails with a permission "auto-denied" error (e.g. Gemini's
  "a tool required the \"command\" permission … auto-denied"): fixed
  for every agent. Headless runs cannot show an approval window, so
  Paneldesk runs all four agents with per-run automatic tool approval
  (Gemini `--dangerously-skip-permissions`, Claude
  `bypassPermissions`, Grok `--always-approve`; ChatGPT gets approval
  mode for every registered MCP server, not just Figma, and network
  access inside its workspace-write sandbox so installs/downloads
  work). Restart the server and retry; explicit deny rules in your
  CLI settings still apply.
- Screen looks outdated: restart the server from the menu, then refresh
  the browser.

## License

Copyright (C) 2026 daehyun24

This program is distributed under the GNU Affero General Public License
v3.0 (AGPL-3.0). You may use, modify, and distribute it freely, but if
you distribute a modified version or offer it as a network service, you
must release the full source code under the same license. See
[LICENSE](LICENSE) for details.
