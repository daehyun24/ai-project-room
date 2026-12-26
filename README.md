# AI Paneldesk

**ChatGPT, Gemini, Claude and Grok work together at one local desk.**

[Download](https://github.com/daehyun24/ai-project-room/releases/latest) | [Demo](#demo) | [Sponsor](https://github.com/sponsors/daehyun24)

<h2>Demo</h2>

https://github.com/user-attachments/assets/4ed3122c-f181-4bdd-a4d4-52d7172f49ca



Four AI panelists at one desk: ChatGPT, Gemini, Claude, and Grok work in
parallel through their own subscription CLIs, review each other's output,
and wait for your approval.

[한국어 README](README.ko.md)

**Version 1.1.3** (package v20) · See [CHANGELOG.md](CHANGELOG.md).

AI Paneldesk is a local-only workspace for running projects with multiple
AI models. Task board on the left, documents and Figma design in the
center, agent chat on the right. The server runs only on your computer
(127.0.0.1:8340) — no external access, no tunnels. There is no automatic
chatter: agents work only when you press Run on a task card or mention
them in chat.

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
the manual. Release packages come in English-default and Korean-default
builds (`default-lang.json` in the package sets the first-run language);
the EN / 한국어 button in the header switches anytime and your choice is
remembered.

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
own terminal first. Set the default UI language with
`AI_PANELDESK_DEFAULT_LANG=en node server.mjs` (or `ko`).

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

To reconnect from scratch, remove the figma MCP in that CLI first
(e.g. `codex mcp remove figma`, `claude mcp remove figma`), then click
the chip again.

## How to use

### Home and projects

- The app opens on the home screen. Project cards show the last message,
  progress, and how many tasks await review. Click to enter; rename and
  delete are on the card.
- Create projects, edit your name, and edit global rules from home.
- The **CLI connect** buttons register each AI: install + login for a
  missing CLI, login window for an installed one.
- Refreshing inside a project stays in that project. Click the logo to
  go home.

### Task board

- Add a task and assign an owner and a reviewer. Status flows
  To do → In progress → Review → Done.
- Pressing Run makes the owner agent actually work in the project
  folder. If the owner is busy, the task queues and starts automatically
  when free. Running or queued tasks cannot be run twice.
- When finished, the task moves to Review and the reviewer checks it
  automatically. If the reviewer is busy or off, it retries later.
- Click a card to flip it and see the result and review summary.
  **Approve** completes it; **Request changes** with a note re-runs the
  owner. Both are logged in Decisions automatically.
- Duplicate, delete, and manual status changes are supported. Changing
  the status of, or approving, a queued task removes it from the queue.

### Chat and mentions

- A message with no mention broadcasts to every enabled agent. They
  answer simultaneously, each seeing only the history before its own
  reply.
- `@ChatGPT`, `@Gemini`, `@Claude`, `@Grok` address one agent.
  `@모두` (everyone) also broadcasts. Mentions inside code blocks or
  quotes are treated as examples and not executed.
- `@Rule` means "edit the project rules (rules.md)"; `@Global` means
  "edit the global rules". Always mention exactly one agent with them,
  e.g. `@Gemini @Rule add a no-casual-speech rule`.

### Docs tab

- A WYSIWYG editor for the project's Markdown documents, with a
  "View source" toggle for raw Markdown.
- Autosaves when you stop typing (Ctrl+S also saves). When an agent
  edits a document, the screen updates and highlights the change; if you
  are editing, a reload banner appears instead.
- Create, rename, and delete documents. Deleted documents go to Trash.
- Documents that could be damaged by conversion (images, nested lists)
  open read-only in the editor with a pointer to source view.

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
- Edit the role text and pick a model per agent. Stronger models use
  more of your subscription allowance.
- Usage is checked without calling a model. Claude has no local usage
  command, so check it with `/usage` inside Claude Code.

### Menu (☰) and search

- Restart/shutdown server, AI status, refresh usage, Windows autostart
  on/off, all agents on/off.
- Project backup: download a zip with the project files, task cards, and
  chat. From home, you pick the project first. **Import project** restores
  a backup zip as a new project.
- Trash: restore deleted documents and projects (original name, tasks,
  and chat included), delete items forever, or empty the trash.
- Keyboard shortcuts, the built-in manual, version & status, and the
  developer's GitHub link.
- Header search covers chat, tasks, and documents (not rules/records).
- Shortcuts: Ctrl+1–4 switch tabs, Ctrl+Shift+N new task,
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
  after registration.
- Screen looks outdated: restart the server from the menu, then refresh
  the browser.

## License

Copyright (C) 2026 daehyun24

This program is distributed under the GNU Affero General Public License
v3.0 (AGPL-3.0). You may use, modify, and distribute it freely, but if
you distribute a modified version or offer it as a network service, you
must release the full source code under the same license. See
[LICENSE](LICENSE) for details.
