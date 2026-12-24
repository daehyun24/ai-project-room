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
  mistral: { name: 'Mistral', role: '독립 검수', cli: 'vibe' },
  grok: { name: 'Grok', role: '실시간 정보 · 검수', cli: 'grok' },
};

function onPath(name) {
  for (const dir of (process.env.PATH || '').split(path.delimiter)) {
    const f = dir && path.join(dir, name);
    if (f && fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  }
  return null;
}

function newestUnder(root, ...rest) {
  if (!root || !fs.existsSync(root)) return null;
  const hits = fs.readdirSync(root).map((d) => path.join(root, d, ...rest)).filter((f) => fs.existsSync(f));
  return hits.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0] || null;
}

// 단톡방 resolveBins 와 같은 탐색 순서 (PATH -> 공식 설치 폴더 -> npm 패키지 내부 실행 파일).
export function resolveBins() {
  const npmRoot = WIN ? path.join(process.env.APPDATA || path.join(HOME, 'AppData', 'Roaming'), 'npm', 'node_modules') : null;
  const first = (...c) => c.find((f) => f && fs.existsSync(f)) || null;
  return {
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
    vibe: first(onPath(exe('vibe')), path.join(HOME, '.local', 'bin', exe('vibe'))),
    grok: first(onPath(exe('grok')), path.join(HOME, '.grok', 'bin', exe('grok')), path.join(HOME, '.local', 'bin', exe('grok'))),
  };
}

function killTree(pid) {
  if (!pid) return;
  if (WIN) { execFile('taskkill', ['/pid', String(pid), '/T', '/F'], () => {}); return; }
  try { process.kill(-pid, 'SIGKILL'); } catch { try { process.kill(pid, 'SIGKILL'); } catch { /* gone */ } }
}

function run(cmd, args, { input, cwd, timeoutMs = 300000, env } = {}) {
  return new Promise((resolve) => {
    const out = [], err = [];
    let timedOut = false, child;
    try {
      child = spawn(cmd, args, { cwd, windowsHide: true, detached: !WIN, env: env ? { ...process.env, ...env } : process.env });
    } catch (e) {
      resolve({ code: -1, stdout: '', stderr: String(e), timedOut: false });
      return;
    }
    const timer = setTimeout(() => { timedOut = true; killTree(child.pid); }, timeoutMs);
    child.stdout.on('data', (d) => out.push(d));
    child.stderr.on('data', (d) => err.push(d));
    child.on('error', (e) => err.push(Buffer.from(String(e))));
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code: timedOut ? -2 : code, stdout: Buffer.concat(out).toString('utf8'), stderr: Buffer.concat(err).toString('utf8'), timedOut });
    });
    child.stdin.on('error', () => {});
    child.stdin.end(input ?? '');
  });
}

// 에이전트 1회 실행. 반환: {ok, text, error} — error 는 사용자에게 보여줄 한국어 문장.
export async function runAgent(id, prompt, cwd, { timeoutMs = 300000, tmpRoot } = {}) {
  const meta = AGENTS[id];
  if (!meta) return { ok: false, text: '', error: `알 수 없는 에이전트입니다: ${id}` };
  const bin = resolveBins()[meta.cli];
  if (!bin) {
    return { ok: false, text: '', error: `${meta.name} CLI(${meta.cli})를 이 컴퓨터에서 찾지 못했습니다. 설치와 로그인을 마친 뒤 '3-AI-상태확인.bat'으로 확인해 주세요.` };
  }
  fs.mkdirSync(cwd, { recursive: true });
  let r, text = '';
  if (id === 'chatgpt') {
    const outFile = path.join(cwd, `.reply-${crypto.randomUUID()}.txt`);
    const args = ['exec', '--skip-git-repo-check', '--ephemeral', '-s', 'workspace-write',
      '-c', 'windows.sandbox="unelevated"',
      // Figma MCP 서버는 첫 실행 때 기동이 늦어 "startup still pending"으로
      // 이번 턴에서 빠질 수 있다. 기동·도구 호출 대기 시간을 넉넉히 준다.
      '-c', 'mcp_servers.figma.startup_timeout_sec=60',
      '-c', 'mcp_servers.figma.tool_timeout_sec=180',
      '--color', 'never', '-C', cwd, '-o', outFile, '-'];
    r = await run(bin, args, { input: prompt, cwd, timeoutMs });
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
    const args = ['--output-format', 'json', '--print-timeout', `${Math.round(timeoutMs / 1000)}s`,
      '--mode', 'accept-edits',
      // 헤드리스에서는 승인 창을 띄울 수 없어 Figma MCP 도구만 미리 허용한다.
      '--settings', '{"permissions":{"allow":["mcp(figma/*)"]}}',
      '-p', prompt];
    r = await run(bin, args, { cwd, timeoutMs: timeoutMs + 10000, env });
    try {
      const j = JSON.parse(r.stdout);
      text = j.response || '';
      if (j.status && j.status !== 'SUCCESS') r.stderr += `\nstatus=${j.status}`;
    } catch { text = r.stdout; }
  } else if (id === 'grok') {
    // Grok Build CLI 헤드리스 실행. 무료 요금제 계정 로그인(~/.grok/auth.json)을 쓴다.
    // --always-approve 가 없으면 도구 실행이 권한 게이트에서 자동 취소된다.
    const promptFile = path.join(cwd, `.prompt-${crypto.randomUUID()}.txt`);
    fs.writeFileSync(promptFile, prompt);
    const args = ['--prompt-file', promptFile, '--output-format', 'json',
      '--always-approve', '--cwd', cwd, '--max-turns', '30'];
    try { r = await run(bin, args, { cwd, timeoutMs }); }
    finally { try { fs.rmSync(promptFile); } catch { /* gone */ } }
    try { text = JSON.parse(r.stdout).text || ''; } catch { text = r.stdout; }
  } else { // mistral / vibe
    const promptFile = path.join(cwd, `.prompt-${crypto.randomUUID()}.txt`);
    fs.writeFileSync(promptFile, prompt);
    const args = ['--workdir', cwd, '--prompt-file', promptFile, '--output', 'text',
      '--approval-policy', 'accept-edits', '--max-turns', '30'];
    try { r = await run(bin, args, { cwd, timeoutMs }); }
    finally { try { fs.rmSync(promptFile); } catch { /* gone */ } }
    text = r.stdout;
  }
  text = (text || '').trim();
  if (r.code === 0 && text) return { ok: true, text, error: '' };
  if (r.timedOut) return { ok: false, text, error: `${meta.name} 실행이 시간 제한(${Math.round(timeoutMs / 1000)}초)을 넘겨 중단됐습니다. 작업을 더 작게 나눠 다시 실행해 주세요.` };
  const tail = (r.stderr || '').trim().slice(-800);
  if (/usage limit|rate.?limit|quota|limit reached/i.test(tail)) {
    const when = tail.match(/try again at ([^.]+)\./i)?.[1];
    return { ok: false, text, error: `${meta.name} 구독 사용량 한도에 도달해 실행할 수 없습니다.${when ? ` 다시 사용할 수 있는 시각: ${when}` : ''}\nFigma 권한 문제가 아닙니다. 한도가 풀린 뒤 다시 실행하거나, 다른 에이전트에게 맡겨 주세요.` };
  }
  if (/MCP server unavailable|startup still pending/i.test(tail)) {
    return { ok: false, text, error: `Figma MCP 서버 기동이 늦어 이번 실행에서 빠졌습니다. 권한 허용 범위 문제가 아니라 연결 기동 지연입니다. 잠시 뒤 다시 실행해 주세요.` };
  }
  if (/login|log in|auth|unauthorized|credential|sign in/i.test(tail)) {
    return { ok: false, text, error: `${meta.name} CLI 로그인이 확인되지 않았습니다. 터미널에서 ${meta.cli} 로그인부터 마친 뒤 다시 실행해 주세요.` };
  }
  return { ok: false, text, error: `${meta.name} 실행에 실패했습니다 (종료 코드 ${r.code}).${tail ? `\n${tail}` : ''}` };
}

export function agentAvailability() {
  const bins = resolveBins();
  return Object.fromEntries(Object.entries(AGENTS).map(([id, m]) => [id, { ...m, installed: !!bins[m.cli] }]));
}
