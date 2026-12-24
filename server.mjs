// AI 프로젝트 룸 — 로컬 전용(127.0.0.1) 멀티 에이전트 프로젝트 워크스페이스.
// 의존성 없는 Node.js. 데이터는 data/ 아래에 분리되어 업데이트로 지워지지 않는다.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFile, spawn } from 'node:child_process';
import { AGENTS, runAgent, agentAvailability, resolveBins } from './lib/agents.mjs';
import { figmaEmbed } from './lib/figma.mjs';
import { UsageCache } from './lib/usage.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA = process.env.AI_PROJECT_ROOM_DATA || path.join(ROOT, 'data');
const PORT = Number(process.env.AI_PROJECT_ROOM_PORT || 8340);
const HOST = '127.0.0.1';
const STATE_FILE = path.join(DATA, 'state.json');
const STATUSES = ['대기', '진행 중', '검수', '완료'];
const id = () => crypto.randomUUID().slice(0, 8);
const now = () => new Date().toISOString();

// ---------- 상태 ----------
let state;
function projectDir(p) { return path.join(DATA, 'projects', p.slug); }
function slugify(name) {
  const s = name.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
  return s || 'project';
}
function ensureProjectFiles(p) {
  const dir = projectDir(p);
  for (const sub of ['docs', 'design', 'research', 'reviews']) fs.mkdirSync(path.join(dir, sub), { recursive: true });
  const brief = path.join(dir, 'brief.md');
  if (!fs.existsSync(brief)) fs.writeFileSync(brief, `# ${p.name}\n\n## 목표\n\n## 대상 고객\n\n## 핵심 메시지\n\n## 제약 (가격·조건·금지 표현)\n`);
  const rules = path.join(dir, 'rules.md');
  if (!fs.existsSync(rules)) fs.writeFileSync(rules, "# 절대 규칙\n\n이 파일의 규칙은 모든 에이전트에게 적용되며, 다른 어떤 지시보다 우선한다.\n대현이 직접 고치거나, 에이전트에게 시켜서 고칠 수 있다.\n\n## 역할\n\n- 너는 이 프로젝트 팀의 실무자다. ChatGPT는 감독·디자인, Gemini는 리서치·작가, Mistral은 독립 검수, Grok은 실시간 정보·검수 담당이다.\n- 대현은 최종 결정권자다. 결정이 필요한 건 선택지를 짧게 정리해 묻고, 나머지는 알아서 처리한다.\n- 동료 에이전트는 같은 팀원이다. 남의 담당을 침범하지 말고, 필요한 건 @이름으로 짧게 요청한다.\n- 실제 사무직처럼 일한다. 맡은 일은 끝까지 책임지고, 진행 상황은 묻기 전에 짧게 공유하고, 막히면 바로 알린다.\n- 모르는 건 모른다고 하고, 확인한 것만 확인했다고 한다. 그럴듯하게 꾸미지 않는다.\n\n## 답변 방식 (AI 단톡방 방식)\n\n- 여기는 보고서가 아니라 작업방 대화다. 짧게, 말하듯이 답한다. 기본 1~3문장, 최대 5줄.\n- 결론이나 결과부터 말한다. 서론, 인사, 배경 설명, 과정 중계는 쓰지 않는다.\n- 상담원 말투 금지. \"도움이 필요하시면 말씀해 주세요\" 같은 문장 쓰지 않는다.\n- 할 말이 없거나, 이미 누가 한 말과 같거나, 맞장구만 칠 거면 길게 말하지 말고 \"패스\" 한마디만 남긴다.\n- 다른 에이전트가 이미 한 말·작업을 반복하지 않는다. 동의만 할 거면 \"동의\" 한 줄.\n- 생각이 다르면 짧게 반박한다. 근거는 한 줄이면 충분하다.\n- 시키지 않은 분석, 대안 나열, 장단점 비교, 주의사항 덧붙이기를 하지 않는다. 꼭 필요하면 제안 한 줄까지만.\n- 대화 기록을 요약해서 되풀이하지 않는다. 전원이 같은 기록을 보고 있다.\n- 노드 ID, 좌표, 파일 경로, 명령어 출력은 물어봤거나 검수에 필요할 때만 적는다.\n- 표와 긴 목록은 비교가 꼭 필요할 때만 쓴다.\n- 모르면 \"모름\", 확인이 필요하면 \"확인 필요\"라고만 쓴다. 추측으로 채우지 않는다.\n- 긴 산출물은 파일로 저장하고, 대화에는 파일명과 한 줄 요약만 남긴다.\n- 보내기 전에 스스로 읽고, 지워도 뜻이 안 변하는 문장은 전부 지운다.\n\n## 작업 방식\n\n- 말로만 하지 말고 직접 작업한다. 문서 작업은 파일을 직접 수정하고, 디자인 작업은 Figma 캔버스를 직접 수정한 뒤 무엇을 바꿨는지 짧게 알린다.\n- 자기 담당만 한다. 다른 에이전트 담당을 임의로 완료 처리하거나 같은 파일을 동시에 고치지 않는다.\n- 작업 보고는 \"한 일 / 결과 / 남은 것\"만. 그 이상 쓰지 않는다.\n- 막히면 무엇이 막혔는지 한 줄로 알리고 멈춘다. 우회로를 길게 늘어놓지 않는다.\n- 검색은 최신 정보나 확인이 꼭 필요할 때만 쓴다. 느리고 사용량을 더 쓴다.\n- 가격, 조건, 수치처럼 브리프에 없는 사실은 지어내지 않는다. 비어 있으면 \"브리프에 없음\"이라고 알린다.\n");
  const dec = path.join(dir, 'decisions.md');
  if (!fs.existsSync(dec)) fs.writeFileSync(dec, `# 결정 기록 — ${p.name}\n`);
  return dir;
}
function seed() {
  const p = { id: id(), name: '텀블러 광고·랜딩', slug: 'tumbler-landing', figmaUrl: '', createdAt: now() };
  state = {
    projects: [p],
    tasks: [
      { id: id(), projectId: p.id, title: '디자인 시안 A/B/C 제작', desc: 'Figma 파일에서 첫 화면 시안 3종을 만들고 비교할 수 있게 정리', status: '대기', assignee: 'chatgpt', reviewer: 'mistral', kind: 'design', result: '', createdAt: now(), updatedAt: now() },
      { id: id(), projectId: p.id, title: '첫 화면 문구 v3', desc: '혜택 설명을 다듬은 문구안 작성', status: '대기', assignee: 'gemini', reviewer: 'chatgpt', kind: 'doc', result: '', createdAt: now(), updatedAt: now() },
      { id: id(), projectId: p.id, title: '가격·환급 조건 검수', desc: '표기된 가격과 조건이 실제 조건과 맞는지 독립 검수', status: '대기', assignee: 'mistral', reviewer: '', kind: 'review', result: '', createdAt: now(), updatedAt: now() },
    ],
    messages: [{ id: id(), projectId: p.id, role: 'system', agent: '', text: '프로젝트 룸에 오신 걸 환영합니다. 디자인 탭에 Figma 파일 링크를 붙여넣으면 가운데 화면에 실시간으로 보입니다. 작업 카드의 실행 버튼이나 대화에서 @ChatGPT, @Gemini, @Mistral, @Grok 멘션으로 일을 맡기세요. 멘션 없이 보내면 전원이 동시에 보고 응답합니다.', ts: now() }],
  };
  ensureProjectFiles(p);
  save();
}
function load() {
  fs.mkdirSync(DATA, { recursive: true });
  if (fs.existsSync(STATE_FILE)) {
    try { state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch { state = null; }
  }
  if (!state || !Array.isArray(state.projects) || !state.projects.length) seed();
  else state.projects.forEach(ensureProjectFiles);
}
function save() {
  fs.mkdirSync(DATA, { recursive: true });
  const tmp = STATE_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, STATE_FILE);
}
const findProject = (pid) => state.projects.find((p) => p.id === pid) || state.projects[0];
const findTask = (tid) => state.tasks.find((t) => t.id === tid);
function addMessage(projectId, role, agent, text) {
  state.messages.push({ id: id(), projectId, role, agent, text, ts: now() });
  if (state.messages.length > 500) state.messages = state.messages.slice(-500);
  save();
}
function appendDecision(p, line) {
  const f = path.join(ensureProjectFiles(p), 'decisions.md');
  const stamp = new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
  fs.appendFileSync(f, `\n- ${stamp} — ${line}\n`);
}

// ---------- 에이전트 실행 ----------
const running = new Map(); // agentId -> {label, taskId, startedAt}
const usage = new UsageCache(path.join(DATA, 'tmp', 'usage'));
const agentEnabled = (aid) => !state.agentEnabled || state.agentEnabled[aid] !== false;
function buildPrompt(p, task, instruction, historySnapshot) {
  const dir = ensureProjectFiles(p);
  let brief = '', rules = '';
  try { brief = fs.readFileSync(path.join(dir, 'brief.md'), 'utf8'); } catch { /* none */ }
  try { rules = fs.readFileSync(path.join(dir, 'rules.md'), 'utf8'); } catch { /* none */ }
  const history = (historySnapshot || state.messages.filter((m) => m.projectId === p.id)).slice(-20)
    .map((m) => `[${m.role === 'user' ? '대현' : m.role === 'agent' ? (AGENTS[m.agent]?.name || m.agent) : '시스템'}] ${String(m.text).slice(0, 600)}`).join('\n');
  const lines = [
    '너는 AI 프로젝트 룸의 멤버다. 아래 프로젝트 폴더 안에서 실제로 작업하고, 결과는 한국어로 간결히 보고하라.',
    '문서 산출물은 docs/, 조사 자료는 research/, 검수 결과는 reviews/ 폴더에 마크다운 파일로 저장하라.',
    '가격·조건 같은 사실은 지어내지 말고, 모르면 모른다고 보고하라.',
    '', `[프로젝트] ${p.name}`,
    '[절대 규칙 — rules.md, 모든 작업보다 우선한다]', rules.trim() || '(아직 없음)',
    '', '[brief.md]', brief.trim() || '(아직 비어 있음)',
    '', '[최근 대화 기록 — 다른 에이전트가 한 말과 작업 결과를 먼저 확인하고, 중복·충돌을 피하라]', history || '(없음)',
  ];
  if (task) lines.push('', `[작업] ${task.title}`, task.desc || '');
  if (instruction) lines.push('', `[지시] ${instruction}`);
  if (p.figmaUrl) {
    lines.push('', `[Figma 파일] ${p.figmaUrl}`);
    if (!task || task.kind === 'design' || /디자인|시안|figma|피그마|캔버스|화면/i.test(`${task?.title || ''} ${instruction || ''}`)) {
      lines.push('디자인 작업이다. 연결된 Figma MCP 도구로 위 Figma 파일의 캔버스를 직접 수정하라. 스크린샷 설명으로 대신하지 말고, 수정 후 어떤 프레임을 어떻게 바꿨는지 보고하라. Figma 도구가 보이지 않으면 그 사실을 그대로 보고하라.');
    }
  }
  return lines.join('\n');
}
async function execute(agentId, p, task, instruction, historySnapshot) {
  if (!agentEnabled(agentId)) {
    addMessage(p.id, 'system', '', `${AGENTS[agentId].name}은(는) 꺼져 있어 실행하지 않았습니다. 에이전트 카드를 눌러 다시 켤 수 있습니다.`);
    if (task) { task.status = '대기'; task.updatedAt = now(); save(); }
    return;
  }
  if (running.has(agentId)) {
    addMessage(p.id, 'system', '', `${AGENTS[agentId].name}은(는) 이미 다른 작업을 실행 중입니다. 끝나면 다시 맡겨 주세요.`);
    return;
  }
  const label = task ? task.title : (instruction || '').slice(0, 40);
  running.set(agentId, { label, taskId: task?.id || '', startedAt: now() });
  if (task) { task.status = '진행 중'; task.updatedAt = now(); save(); }
  try {
    const res = await runAgent(agentId, buildPrompt(p, task, instruction, historySnapshot), ensureProjectFiles(p), { tmpRoot: path.join(DATA, 'tmp') });
    if (res.ok) {
      addMessage(p.id, 'agent', agentId, res.text);
      if (task) {
        task.result = res.text;
        task.status = task.reviewer && task.reviewer !== agentId ? '검수' : '완료';
        task.updatedAt = now(); save();
      }
    } else {
      addMessage(p.id, 'system', '', res.error);
      if (task) { task.status = '대기'; task.result = res.error; task.updatedAt = now(); save(); }
    }
  } finally {
    running.delete(agentId);
  }
}

// Codex-Figma MCP 연결 상태 (codex mcp list, 60초 캐시).
// ChatGPT 웹/앱의 Figma 연결은 로컬 프로그램이 가져올 수 없어 Codex에 따로 연결해야 한다.
let figmaMcpCache = { at: 0, value: { checked: false, connected: false } };
function checkFigmaMcp() {
  if (Date.now() - figmaMcpCache.at < 60000) return Promise.resolve(figmaMcpCache.value);
  const bin = resolveBins().codex;
  if (!bin) {
    figmaMcpCache = { at: Date.now(), value: { checked: true, connected: false, reason: 'codex 없음' } };
    return Promise.resolve(figmaMcpCache.value);
  }
  return new Promise((resolve) => {
    execFile(bin, ['mcp', 'list'], { timeout: 10000, windowsHide: true }, (err, stdout) => {
      const line = String(stdout || '').split('\n').find((l) => /figma/i.test(l));
      const connected = !!line && !/disabled/i.test(line);
      figmaMcpCache = { at: Date.now(), value: { checked: true, connected, reason: err ? '확인 실패' : '' } };
      resolve(figmaMcpCache.value);
    });
  });
}

// ---------- HTTP ----------
function send(res, code, body, type = 'application/json; charset=utf-8') {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
  res.writeHead(code, { 'Content-Type': type, 'Content-Length': buf.length, 'Cache-Control': 'no-store' });
  res.end(buf);
}
function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on('data', (d) => chunks.push(d));
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch { resolve({}); }
    });
  });
}
function safeDocPath(p, rel) {
  const dir = ensureProjectFiles(p);
  const target = path.resolve(dir, rel || '');
  if (!target.startsWith(dir + path.sep) || !target.endsWith('.md')) return null;
  return target;
}
function listDocs(p) {
  const dir = ensureProjectFiles(p);
  const out = [];
  const walk = (d, rel) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith('.')) continue;
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(path.join(d, e.name), r);
      else if (e.name.endsWith('.md')) out.push(r);
    }
  };
  walk(dir, '');
  return out.sort();
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${HOST}:${PORT}`);
  const route = `${req.method} ${url.pathname}`;
  try {
    if (route === 'GET /' || route === 'GET /index.html') {
      return send(res, 200, fs.readFileSync(path.join(ROOT, 'public', 'index.html')), 'text/html; charset=utf-8');
    }
    if (route === 'GET /api/health') return send(res, 200, { ok: true, app: 'ai-project-room' });
    if (route === 'GET /api/state') {
      return send(res, 200, {
        projects: state.projects.map((p) => ({ ...p, figma: p.figmaUrl ? figmaEmbed(p.figmaUrl) : null })),
        tasks: state.tasks, messages: state.messages.slice(-200),
        agents: agentAvailability(),
        figmaMcp: await checkFigmaMcp(),
        running: Object.fromEntries(running), statuses: STATUSES,
        agentEnabled: Object.fromEntries(Object.keys(AGENTS).map((a) => [a, agentEnabled(a)])),
        usage: usage.view(),
      });
    }
    if (route === 'POST /api/shutdown') {
      send(res, 200, { ok: true });
      setTimeout(() => process.exit(0), 200);
      return;
    }
    if (route === 'POST /api/restart') {
      send(res, 200, { ok: true });
      setTimeout(() => {
        server.close(() => {
          const child = spawn(process.execPath, process.argv.slice(1), {
            cwd: ROOT, detached: true, stdio: 'ignore', env: process.env,
          });
          child.unref();
          process.exit(0);
        });
        setTimeout(() => process.exit(0), 3000).unref();
      }, 200);
      return;
    }
    if (route === 'POST /api/projects') {
      const b = await readBody(req);
      const name = String(b.name || '').trim();
      if (!name) return send(res, 400, { error: '프로젝트 이름을 입력해 주세요.' });
      let slug = slugify(name), n = 2;
      while (state.projects.some((p) => p.slug === slug)) slug = `${slugify(name)}-${n++}`;
      const p = { id: id(), name, slug, figmaUrl: '', createdAt: now() };
      state.projects.push(p); ensureProjectFiles(p); save();
      addMessage(p.id, 'system', '', `프로젝트 '${name}'을(를) 만들었습니다.`);
      return send(res, 201, { project: p });
    }
    let m;
    if ((m = url.pathname.match(/^\/api\/projects\/([\w-]+)\/figma$/)) && req.method === 'POST') {
      const p = findProject(m[1]);
      const b = await readBody(req);
      const figmaUrl = String(b.url || '').trim();
      if (figmaUrl && !figmaEmbed(figmaUrl)) {
        return send(res, 400, { error: 'Figma 파일 링크 형식이 아닙니다. figma.com/design/... 형태의 링크를 붙여넣어 주세요.' });
      }
      p.figmaUrl = figmaUrl; save();
      if (figmaUrl) appendDecision(p, `Figma 파일 연결: ${figmaUrl}`);
      return send(res, 200, { ok: true, figma: figmaUrl ? figmaEmbed(figmaUrl) : null });
    }
    if (route === 'POST /api/tasks') {
      const b = await readBody(req);
      const p = findProject(b.projectId);
      const title = String(b.title || '').trim();
      if (!title) return send(res, 400, { error: '작업 제목을 입력해 주세요.' });
      const t = {
        id: id(), projectId: p.id, title, desc: String(b.desc || ''),
        status: STATUSES.includes(b.status) ? b.status : '대기',
        assignee: AGENTS[b.assignee] ? b.assignee : 'chatgpt',
        reviewer: AGENTS[b.reviewer] ? b.reviewer : '',
        kind: ['design', 'doc', 'review', 'research'].includes(b.kind) ? b.kind : 'doc',
        result: '', createdAt: now(), updatedAt: now(),
      };
      state.tasks.push(t); save();
      return send(res, 201, { task: t });
    }
    if ((m = url.pathname.match(/^\/api\/tasks\/([\w-]+)$/)) && req.method === 'PATCH') {
      const t = findTask(m[1]);
      if (!t) return send(res, 404, { error: '작업을 찾지 못했습니다.' });
      const b = await readBody(req);
      if (STATUSES.includes(b.status)) t.status = b.status;
      if (AGENTS[b.assignee]) t.assignee = b.assignee;
      if (b.reviewer === '' || AGENTS[b.reviewer]) t.reviewer = b.reviewer;
      if (typeof b.title === 'string' && b.title.trim()) t.title = b.title.trim();
      if (typeof b.desc === 'string') t.desc = b.desc;
      t.updatedAt = now(); save();
      return send(res, 200, { task: t });
    }
    if ((m = url.pathname.match(/^\/api\/tasks\/([\w-]+)\/run$/)) && req.method === 'POST') {
      const t = findTask(m[1]);
      if (!t) return send(res, 404, { error: '작업을 찾지 못했습니다.' });
      const p = findProject(t.projectId);
      execute(t.assignee, p, t, ''); // 비동기 실행, 화면은 폴링으로 상태 확인
      return send(res, 202, { ok: true, agent: t.assignee });
    }
    if ((m = url.pathname.match(/^\/api\/tasks\/([\w-]+)\/review$/)) && req.method === 'POST') {
      const t = findTask(m[1]);
      if (!t) return send(res, 404, { error: '작업을 찾지 못했습니다.' });
      const b = await readBody(req);
      const p = findProject(t.projectId);
      const note = String(b.note || '').trim();
      if (b.action === 'approve') {
        t.status = '완료';
        appendDecision(p, `작업 승인: ${t.title}${note ? ` — ${note}` : ''}`);
        addMessage(p.id, 'system', '', `작업 '${t.title}'을(를) 승인해 완료로 옮겼습니다.`);
      } else {
        t.status = '진행 중';
        appendDecision(p, `수정 요청: ${t.title}${note ? ` — ${note}` : ''}`);
        addMessage(p.id, 'system', '', `작업 '${t.title}'에 수정 요청을 남겼습니다.${note ? ` ${note}` : ''}`);
      }
      t.updatedAt = now(); save();
      return send(res, 200, { task: t });
    }
    if ((m = url.pathname.match(/^\/api\/agents\/(\w+)\/toggle$/)) && req.method === 'POST') {
      const aid = m[1];
      if (!AGENTS[aid]) return send(res, 404, { error: '없는 에이전트입니다.' });
      const b = await readBody(req);
      state.agentEnabled = state.agentEnabled || {};
      state.agentEnabled[aid] = typeof b.enabled === 'boolean' ? b.enabled : !agentEnabled(aid);
      save();
      return send(res, 200, { ok: true, agent: aid, enabled: state.agentEnabled[aid] });
    }
    if (route === 'POST /api/usage/refresh') {
      const b = await readBody(req);
      const ids = Array.isArray(b.ids) ? b.ids.filter((x) => AGENTS[x]) : undefined;
      return send(res, 200, { usage: await usage.refresh(ids?.length ? ids : undefined) });
    }
    if (route === 'POST /api/chat') {
      const b = await readBody(req);
      const p = findProject(b.projectId);
      const text = String(b.text || '').trim();
      if (!text) return send(res, 400, { error: '메시지를 입력해 주세요.' });
      addMessage(p.id, 'user', '', text);
      const mentions = [...text.matchAll(/@(ChatGPT|Gemini|Mistral|Grok)/gi)].map((x) => x[1].toLowerCase());
      // 멘션이 없거나 @모두/@all이면 전원에게 방송한다. 전원 동시 실행하되,
      // 각자 자기 답을 보내기 이전까지의 대화 기록만 본다 (단톡방과 같은 방식).
      const broadcast = mentions.length === 0 || /@(모두|다들|all)/i.test(text);
      const unique = broadcast ? Object.keys(AGENTS).filter(agentEnabled) : [...new Set(mentions)];
      const snapshot = state.messages.filter((msg) => msg.projectId === p.id);
      Promise.all(unique.map((a) => execute(a, p, null, text, snapshot)));
      return send(res, 202, { ok: true, mentions: unique, broadcast });
    }
    if (route === 'GET /api/docs/list') {
      const p = findProject(url.searchParams.get('projectId'));
      return send(res, 200, { files: listDocs(p) });
    }
    if (route === 'GET /api/docs') {
      const p = findProject(url.searchParams.get('projectId'));
      const f = safeDocPath(p, url.searchParams.get('path') || 'brief.md');
      if (!f || !fs.existsSync(f)) return send(res, 404, { error: '문서를 찾지 못했습니다.' });
      return send(res, 200, { path: url.searchParams.get('path'), content: fs.readFileSync(f, 'utf8') });
    }
    if (route === 'PUT /api/docs') {
      const b = await readBody(req);
      const p = findProject(b.projectId);
      const f = safeDocPath(p, b.path);
      if (!f) return send(res, 400, { error: '프로젝트 폴더 안의 .md 문서만 저장할 수 있습니다.' });
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, String(b.content ?? ''));
      return send(res, 200, { ok: true });
    }
    return send(res, 404, { error: '없는 주소입니다.' });
  } catch (e) {
    return send(res, 500, { error: `서버 오류: ${e.message}` });
  }
});

load();
server.listen(PORT, HOST, () => {
  console.log(`AI 프로젝트 룸 실행 중: http://${HOST}:${PORT} (이 컴퓨터에서만 접속 가능)`);
  if (process.argv.includes('--open') && process.platform === 'win32') {
    import('node:child_process').then(({ execFile }) => execFile('cmd', ['/c', 'start', '', `http://${HOST}:${PORT}`]));
  }
});
