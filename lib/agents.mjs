// AI CLI 어댑터. ~/ai-chatroom-guide/lib/agents.mjs 의 호출 방식을 재사용하되,
// 프로젝트 룸에서는 에이전트가 프로젝트 폴더 안에서 실제로 파일을 만들고 고칠 수 있게
// 쓰기 권한 모드로 실행한다. API 키는 쓰지 않고 로그인된 구독 CLI만 쓴다.
//
// 중요: Codex는 --ignore-user-config 를 붙이지 않는다. 사용자가 Codex에 연결해 둔
// Figma MCP 설정(~/.codex/config.toml)이 그대로 로드되어야 캔버스를 직접 수정할 수 있다.
import { spawn, execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

const HOME = os.homedir();
const WIN = process.platform === 'win32';
const exe = (name) => (WIN ? `${name}.exe` : name);

export const AGENTS = {
  chatgpt: { name: 'ChatGPT', role: '감독 · 디자인', cli: 'codex' },
  gemini: { name: 'Gemini', role: '리서치 · 작가', cli: 'agy' },
  claude: { name: 'Claude', role: '독립 검수', cli: 'claude' },
  grok: { name: 'Grok', role: '실시간 정보 · 검수', cli: 'grok' },
};

const safeStat = (f) => { try { return fs.statSync(f); } catch { return null; } };
const safeExists = (f) => { try { return !!f && fs.existsSync(f); } catch { return false; } };

function onPath(name) {
  for (const dir of (process.env.PATH || '').split(path.delimiter)) {
    const f = dir && path.join(dir, name);
    if (f && safeStat(f)?.isFile()) return f;
  }
  return null;
}

function newestUnder(root, ...rest) {
  if (!root || !safeExists(root)) return null;
  let names;
  try { names = fs.readdirSync(root); } catch { return null; }
  const hits = names.map((d) => path.join(root, d, ...rest)).filter(safeExists);
  return hits.sort((a, b) => (safeStat(b)?.mtimeMs || 0) - (safeStat(a)?.mtimeMs || 0))[0] || null;
}

// 단톡방 resolveBins 와 같은 탐색 순서 (PATH -> 공식 설치 폴더 -> npm 패키지 내부 실행 파일).
let binsCache = { at: 0, value: null };
export function resolveBins() {
  // /api/state 폴링마다 파일시스템을 뒤지지 않게 10초 캐시.
  if (binsCache.value && Date.now() - binsCache.at < 10000) return binsCache.value;
  const npmRoot = WIN ? path.join(process.env.APPDATA || path.join(HOME, 'AppData', 'Roaming'), 'npm', 'node_modules') : null;
  const first = (...c) => c.find(safeExists) || null;
  const bins = {
    codex: first(
      onPath(exe('codex')),
      WIN ? path.join(process.env.LOCALAPPDATA || path.join(HOME, 'AppData', 'Local'), 'Programs', 'OpenAI', 'Codex', 'bin', 'codex.exe')
        : path.join(HOME, '.local', 'bin', 'codex'),
      WIN && newestUnder(path.join(HOME, 'AppData', 'Local', 'OpenAI', 'Codex', 'bin'), 'codex.exe'),
      npmRoot && newestUnder(path.join(npmRoot, '@openai', 'codex', 'vendor'), 'codex', 'codex.exe'),
    ),
    agy: first(
      onPath(exe('agy')),
      WIN ? path.join(HOME, 'AppData', 'Local', 'agy', 'bin', 'agy.exe') : path.join(HOME, '.local', 'bin', 'agy'),
    ),
    claude: first(onPath(exe('claude')), path.join(HOME, '.local', 'bin', exe('claude'))),
    grok: first(onPath(exe('grok')), path.join(HOME, '.grok', 'bin', exe('grok')), path.join(HOME, '.local', 'bin', exe('grok'))),
  };
  binsCache = { at: Date.now(), value: bins };
  return bins;
}

function killTree(pid) {
  if (!pid) return;
  if (WIN) { execFile('taskkill', ['/pid', String(pid), '/T', '/F'], () => {}); return; }
  try { process.kill(-pid, 'SIGKILL'); } catch { try { process.kill(pid, 'SIGKILL'); } catch { /* gone */ } }
}

export { killTree };
function run(cmd, args, { input, cwd, timeoutMs = 300000, env, onSpawn } = {}) {
  return new Promise((resolve) => {
    const out = [], err = [];
    let outBytes = 0, errBytes = 0, outTrunc = false, errTrunc = false;
    const CAP = 2 * 1024 * 1024; // 출력 폭주 시 메모리 보호: 각 2MB까지만 보관
    const pushCapped = (arr, d, kind) => {
      const used = kind === 'out' ? outBytes : errBytes;
      if (used >= CAP) { if (kind === 'out') outTrunc = true; else errTrunc = true; return; }
      const slice = d.length > CAP - used ? d.subarray(0, CAP - used) : d;
      if (slice.length < d.length) { if (kind === 'out') outTrunc = true; else errTrunc = true; }
      arr.push(slice);
      if (kind === 'out') outBytes += slice.length; else errBytes += slice.length;
    };
    let timedOut = false, child;
    try {
      child = spawn(cmd, args, { cwd, windowsHide: true, detached: !WIN, env: env ? { ...process.env, ...env } : process.env });
    } catch (e) {
      resolve({ code: -1, stdout: '', stderr: String(e), timedOut: false });
      return;
    }
    if (onSpawn) onSpawn(child.pid);
    const timer = setTimeout(() => { timedOut = true; killTree(child.pid); }, timeoutMs);
    child.stdout.on('data', (d) => pushCapped(out, d, 'out'));
    child.stderr.on('data', (d) => pushCapped(err, d, 'err'));
    child.on('error', (e) => err.push(Buffer.from(String(e))));
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code: timedOut ? -2 : code, stdout: Buffer.concat(out).toString('utf8') + (outTrunc ? '\n[출력이 길어 앞부분만 표시합니다]' : ''), stderr: Buffer.concat(err).toString('utf8') + (errTrunc ? '\n[오류 출력이 길어 앞부분만 표시합니다]' : ''), timedOut });
    });
    child.stdin.on('error', () => {});
    child.stdin.end(input ?? '');
  });
}

// 에이전트 1회 실행. 반환: {ok, text, error} — error 는 사용자에게 보여줄 한국어 문장.
export async function runAgent(id, prompt, cwd, { timeoutMs = 600000, tmpRoot, onSpawn, model, allowFiles, lang = 'ko' } = {}) {
  const en = lang === 'en';
  const t = (ko, enText) => (en ? enText : ko);
  const meta = AGENTS[id];
  if (!meta) return { ok: false, text: '', error: t(`알 수 없는 에이전트입니다: ${id}`, `Unknown agent: ${id}`) };
  const bin = resolveBins()[meta.cli];
  if (!bin) {
    return { ok: false, text: '', error: t(`${meta.name} CLI(${meta.cli})를 이 컴퓨터에서 찾지 못했습니다. 홈 화면 CLI 연결에서 해당 AI 버튼을 눌러 설치와 로그인을 마쳐 주세요.`, `Could not find the ${meta.name} CLI (${meta.cli}) on this computer. Click that AI button under CLI connect on Home to install and sign in.`) };
  }
  fs.mkdirSync(cwd, { recursive: true });
  let r, text = '';
  if (id === 'chatgpt') {
    const outFile = path.join(cwd, `.reply-${crypto.randomUUID()}.txt`);
    // 권한: workspace-write 샌드박스 — 쓰기는 프로젝트 폴더 안으로 제한된다.
    // Figma MCP가 등록되지 않은 사용자에게 타임아웃 오버라이드를 붙이면
    // transport 없는 불완전 항목이 돼 Codex가 즉시 종료된다. 등록된 경우에만 붙인다.
    let mcpServers = [];
    const codexHome = process.env.CODEX_HOME || path.join(HOME, '.codex');
    try {
      const toml = fs.readFileSync(path.join(codexHome, 'config.toml'), 'utf8');
      // [mcp_servers.이름] 섹션만 수집한다. [mcp_servers.이름.env] 같은 하위 섹션은 제외.
      mcpServers = [...toml.matchAll(/^\[mcp_servers\.(?:"([^"]+)"|'([^']+)'|([A-Za-z0-9_-]+))\]\s*$/gm)]
        .map((m) => m[1] || m[2] || m[3]);
    } catch { /* 미등록 */ }
    const figmaRegistered = mcpServers.includes('figma');
    const tomlKey = (name) => (/^[A-Za-z0-9_-]+$/.test(name) ? name : JSON.stringify(name));
    const args = ['exec', '--skip-git-repo-check', '--ephemeral', '-s', 'workspace-write',
      ...(WIN ? ['-c', 'windows.sandbox="unelevated"'] : []),
      // workspace-write 기본값은 네트워크 차단이라 npm install·curl·git fetch
      // 같은 명령이 전부 실패한다. 쓰기 범위는 프로젝트 폴더로 유지하되
      // 네트워크만 연다 (다른 에이전트들의 자동 승인과 같은 취지).
      '-c', 'sandbox_workspace_write.network_access=true',
      // Figma MCP 서버는 첫 실행 때 기동이 늦어 "startup still pending"으로
      // 이번 턴에서 빠질 수 있다. 기동·도구 호출 대기 시간을 넉넉히 준다.
      ...(figmaRegistered ? ['-c', 'mcp_servers.figma.startup_timeout_sec=60',
        '-c', 'mcp_servers.figma.tool_timeout_sec=180'] : []),
      // 헤드리스 exec는 MCP 도구 승인 창을 띄울 수 없어, 승인 설정이 없는
      // 등록은 Figma뿐 아니라 어떤 MCP 서버든 호출이 전부 차단된다.
      // 등록된 모든 MCP 서버에 실행 시에만 승인 모드를 켠다.
      ...mcpServers.flatMap((name) => ['-c', `mcp_servers.${tomlKey(name)}.default_tools_approval_mode="approve"`]),
      // @Global 등 프로젝트 밖 허용 파일은 그 폴더를 쓰기 가능 디렉터리로 추가한다.
      ...(allowFiles || []).flatMap((f) => ['--add-dir', path.dirname(f)]),
      ...(model ? ['-m', model] : []),
      '--color', 'never', '-C', cwd, '-o', outFile, '-'];
    r = await run(bin, args, { input: prompt, cwd, timeoutMs, onSpawn });
    try { text = fs.readFileSync(outFile, 'utf8'); fs.rmSync(outFile); } catch { text = ''; }
    if (!text.trim()) text = r.stdout;
  } else if (id === 'gemini') {
    // agy는 임시 폴더를 읽을 수 있어 TEMP를 룸 전용 빈 폴더로 돌린다 (단톡방과 같은 방식).
    let env;
    if (tmpRoot) {
      const tmp = path.join(tmpRoot, 'agy');
      fs.mkdirSync(tmp, { recursive: true });
      env = { TEMP: tmp, TMP: tmp, TMPDIR: tmp };
    }
    // 권한: 헤드리스에서는 승인 창을 띄울 수 없어, 셸 명령(command) 도구가
    // 필요한 작업은 자동 거부되고 출력 없이 종료 코드 0으로 실패했다
    // ("a tool required the \"command\" permission ... auto-denied").
    // Grok의 --always-approve와 같은 이유로 실행 단위 자동 승인을 켠다.
    // 명시적 deny 규칙·조직 정책은 그래도 적용된다.
    // agy에는 프롬프트 파일 옵션이 없어, 프롬프트를 파일에 쓰고 읽으라고 지시한다.
    // argv로 넘기면 Windows 명령줄 한도(~32k)에 걸릴 수 있다.
    const promptFile = path.join(cwd, `.prompt-${crypto.randomUUID()}.txt`);
    fs.writeFileSync(promptFile, prompt);
    const args = ['--output-format', 'json', '--print-timeout', `${Math.round(timeoutMs / 1000)}s`,
      '--mode', 'accept-edits', '--dangerously-skip-permissions',
      // 자동 승인과 별개로 Figma MCP 도구와 프롬프트 파일 허용 규칙도 유지한다.
      '--settings', JSON.stringify({ permissions: { allow: ['mcp(figma/*)', `read_file(${promptFile})`,
        ...(allowFiles || []).flatMap((f) => [`read_file(${f})`, `write_file(${f})`])] } }),
      ...(model ? ['--model', model] : []),
      '-p', en ? `Read the file ${path.basename(promptFile)} in the working folder and carry out the instructions inside it exactly. The file content is your instruction.` : `작업 폴더의 ${path.basename(promptFile)} 파일을 읽고, 그 안에 적힌 지시를 그대로 수행하라. 파일 내용은 너에게 주는 지시문이다.`];
    try { r = await run(bin, args, { cwd, timeoutMs: timeoutMs + 10000, env, onSpawn }); }
    finally { try { fs.rmSync(promptFile); } catch { /* gone */ } }
    try {
      const j = JSON.parse(r.stdout);
      text = j.response || '';
      if (j.status && j.status !== 'SUCCESS') r.stderr += `\nstatus=${j.status}`;
    } catch { text = r.stdout; }
  } else if (id === 'grok') {
    // Grok Build CLI 헤드리스 실행. 무료 요금제 계정 로그인(~/.grok/auth.json)을 쓴다.
    // 권한: --permission-mode acceptEdits는 헤드리스에서 편집 도구가 권한 게이트에
    // 막혀 실패하는 것으로 확인돼, --always-approve를 유지한다. --sandbox workspace
    // 프로필은 Windows에서의 동작이 검증되지 않아(미정의 프로필이면 실행 자체가
    // 거부될 수 있음) 넣지 않았다. 작업 폴더는 --cwd로 프로젝트 폴더에 고정한다.
    const promptFile = path.join(cwd, `.prompt-${crypto.randomUUID()}.txt`);
    fs.writeFileSync(promptFile, prompt);
    const args = ['--prompt-file', promptFile, '--output-format', 'json',
      '--always-approve', '--cwd', cwd, '--max-turns', '30',
      ...(model ? ['-m', model] : [])];
    try { r = await run(bin, args, { cwd, timeoutMs, onSpawn }); }
    finally { try { fs.rmSync(promptFile); } catch { /* gone */ } }
    try { text = JSON.parse(r.stdout).text || ''; } catch { text = r.stdout; }
  } else { // claude / Claude Code
    // 헤드리스: claude -p, 프롬프트는 stdin으로 넘겨 명령줄 한도를 피한다.
    // 권한: acceptEdits는 편집만 자동 승인해 셸 명령(Bash)·웹 조회·Figma 외
    // MCP 도구가 헤드리스에서 승인 불가로 자동 거부됐다 (Gemini command
    // auto-denied와 같은 부류). Gemini/Grok와 같은 실행 단위 자동 승인인
    // bypassPermissions로 실행한다. 사용자 설정의 명시적 deny 규칙은 적용된다.
    const args = ['-p', '--output-format', 'json', '--permission-mode', 'bypassPermissions',
      '--allowedTools', 'mcp__figma__*', '--max-turns', '30',
      ...(allowFiles || []).flatMap((f) => ['--add-dir', path.dirname(f)]),
      ...(model ? ['--model', model] : [])];
    r = await run(bin, args, { input: prompt, cwd, timeoutMs, onSpawn });
    try {
      const j = JSON.parse(r.stdout);
      text = j.result || '';
      if (j.is_error) r.stderr += `\n${j.result || 'claude error'}`;
    } catch { text = r.stdout; }
  }
  text = (text || '').trim();
  if (r.code === 0 && text) return { ok: true, text, error: '' };
  if (r.timedOut) return { ok: false, text, error: t(`${meta.name} 실행이 시간 제한(${Math.round(timeoutMs / 1000 / 60)}분)을 넘겨 중단됐습니다. 작업을 더 작게 나눠 다시 실행해 주세요.`, `${meta.name} exceeded the time limit (${Math.round(timeoutMs / 1000 / 60)} min) and was stopped. Split the task into smaller pieces and run it again.`) };
  const tail = (r.stderr || '').trim().slice(-800);
  if (/usage limit|rate.?limit|quota|limit reached/i.test(tail)) {
    const when = tail.match(/try again at ([^.]+)\./i)?.[1];
    return { ok: false, text, error: t(`${meta.name} 구독 사용량 한도에 도달해 실행할 수 없습니다.${when ? ` 다시 사용할 수 있는 시각: ${when}` : ''}\nFigma 권한 문제가 아닙니다. 한도가 풀린 뒤 다시 실행하거나, 다른 에이전트에게 맡겨 주세요.`, `${meta.name} has reached its subscription usage limit and cannot run.${when ? ` Available again at: ${when}` : ''}\nThis is not a Figma permission problem. Run it again after the limit resets, or assign it to another agent.`) };
  }
  if (/MCP server unavailable|startup still pending/i.test(tail)) {
    return { ok: false, text, error: t(`Figma MCP 서버 기동이 늦어 이번 실행에서 빠졌습니다. 권한 허용 범위 문제가 아니라 연결 기동 지연입니다. 잠시 뒤 다시 실행해 주세요.`, `The Figma MCP server started too slowly and was left out of this run. This is a startup delay, not a permission issue. Try again in a moment.`) };
  }
  if (/auto-denied|permission (?:was )?denied|requires? (?:the )?"?\w+"? permission|not allowed by (?:your )?settings/i.test(tail)) {
    return { ok: false, text, error: t(`${meta.name} 도구 권한이 거부돼 실행이 막혔습니다. Paneldesk는 실행 단위 자동 승인으로 실행하므로, 보통은 CLI 설정의 명시적 deny 규칙이나 조직 정책이 막은 경우입니다. 해당 CLI 설정에서 거부 규칙을 확인한 뒤 다시 실행해 주세요.\n${tail}`, `${meta.name} was blocked by a tool-permission denial. Paneldesk runs with per-run automatic approval, so this is usually an explicit deny rule in the CLI settings or an organization policy. Check the deny rules in that CLI's settings and run it again.\n${tail}`) };
  }
  if (/login|log in|auth|unauthorized|credential|sign in/i.test(tail)) {
    return { ok: false, text, error: t(`${meta.name} CLI 로그인이 확인되지 않았습니다. 터미널에서 ${meta.cli} 로그인부터 마친 뒤 다시 실행해 주세요.`, `${meta.name} CLI sign-in could not be confirmed. Sign in with ${meta.cli} in a terminal first, then run it again.`) };
  }
  return { ok: false, text, error: t(`${meta.name} 실행에 실패했습니다 (종료 코드 ${r.code}).${tail ? `\n${tail}` : ''}`, `${meta.name} failed to run (exit code ${r.code}).${tail ? `\n${tail}` : ''}`) };
}

export function agentAvailability() {
  const bins = resolveBins();
  return Object.fromEntries(Object.entries(AGENTS).map(([id, m]) => [id, { ...m, installed: !!bins[m.cli] }]));
}
