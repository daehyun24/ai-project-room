// 에이전트 사용량 조회. 모델 호출을 쓰지 않는 로컬 명령/RPC만 사용한다.
//   ChatGPT  codex app-server JSON-RPC  account/rateLimits/read
//   Gemini   agy -p "/usage" --output-format json
//   Grok     grok agent stdio (ACP)     _x.ai/billing
//   Claude   사용량 조회용 로컬 명령이 없어 안내만 표시한다 (/usage는 대화형 전용).
import { spawn, execFile } from 'node:child_process';
import fs from 'node:fs';
import { resolveBins } from './agents.mjs';

const WIN = process.platform === 'win32';
const round1 = (x) => Math.round(x * 10) / 10;

function rpcOnce(cmd, args, steps, { cwd, timeoutMs = 30000 } = {}) {
  return new Promise((resolve, reject) => {
    let child;
    try { child = spawn(cmd, args, { cwd, windowsHide: true, detached: !WIN }); } catch (e) { reject(e); return; }
    const results = [];
    let i = 0, nextId = 1, waiting = null, done = false, buf = '';
    const finish = (err) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { child.stdin.end(); } catch { /* closed */ }
      if (child.pid) {
        if (WIN) execFile('taskkill', ['/pid', String(child.pid), '/T', '/F'], () => {});
        else { try { process.kill(-child.pid, 'SIGKILL'); } catch { try { process.kill(child.pid, 'SIGKILL'); } catch { /* gone */ } } }
      }
      if (err) reject(err); else resolve(results);
    };
    const timer = setTimeout(() => finish(new Error('사용량 조회 시간 초과')), timeoutMs);
    const write = (obj) => { try { child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...obj }) + '\n'); } catch { /* closed */ } };
    const sendNext = () => {
      while (i < steps.length) {
        const s = steps[i++];
        if (s.notify) { write({ method: s.notify, ...(s.params ? { params: s.params } : {}) }); continue; }
        waiting = nextId++;
        write({ id: waiting, method: s.method, params: s.params ?? {} });
        return;
      }
      finish();
    };
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (d) => {
      buf += d;
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line) continue;
        let msg;
        try { msg = JSON.parse(line); } catch { continue; }
        if (msg.id != null && msg.method) write({ id: msg.id, error: { code: -32601, message: 'not supported' } });
        else if (msg.id === waiting) {
          if (msg.error) { finish(new Error(msg.error.message || 'rpc error')); return; }
          results.push(msg.result);
          waiting = null;
          sendNext();
        }
      }
    });
    child.stderr.on('data', () => {});
    child.stdin.on('error', () => {});
    child.on('error', (e) => finish(e));
    child.on('close', () => finish(done ? null : new Error('조회 프로세스가 먼저 종료됐습니다')));
    sendNext();
  });
}

function runText(cmd, args, { cwd, timeoutMs = 45000 } = {}) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { cwd, timeout: timeoutMs, windowsHide: true, maxBuffer: 4 * 1024 * 1024 }, (err, stdout) => {
      if (err && !stdout) reject(err);
      else resolve(String(stdout || ''));
    });
  });
}

function windowLabel(mins) {
  if (mins === 300) return '5시간';
  if (mins === 10080) return '주간';
  if (mins >= 1440 && mins % 1440 === 0) return `${mins / 1440}일`;
  return `${Math.round(mins / 60)}시간`;
}

const FETCHERS = {
  async chatgpt(bins, cwd) {
    const res = await rpcOnce(bins.codex, ['app-server'], [
      { method: 'initialize', params: { clientInfo: { name: 'ai-project-room', title: 'AI Paneldesk', version: '0.1.0' } } },
      { notify: 'initialized' },
      { method: 'account/rateLimits/read' },
    ], { cwd });
    const rl = res[1]?.rateLimits;
    if (!rl) throw new Error('사용량 데이터가 없습니다');
    const windows = [];
    for (const [key, w] of [['primary', rl.primary], ['secondary', rl.secondary]]) {
      if (!w) continue;
      windows.push({ label: windowLabel(w.windowDurationMins), usedPct: Number(w.usedPercent), resetsAt: w.resetsAt ? w.resetsAt * 1000 : null });
    }
    const plan = { prolite: 'Pro Lite', pro: 'Pro', plus: 'Plus', team: 'Team', business: 'Business', enterprise: 'Enterprise', free: 'Free' }[rl.planType] || rl.planType || null;
    const note = rl.spendControlReached ? '지출 한도 도달' : rl.rateLimitReachedType ? '한도 도달' : null;
    return { plan, windows, note };
  },
  async gemini(bins, cwd) {
    const out = await runText(bins.agy, ['-p', '/usage', '--output-format', 'json'], { cwd });
    const j = JSON.parse(out);
    const groups = j.command?.data?.groups || [];
    const g = groups.find((x) => /gemini/i.test(x.name)) || groups[0];
    if (!g) throw new Error('사용량 데이터가 없습니다');
    const windows = (g.buckets || []).map((bk) => ({
      label: bk.window === '5h' ? '5시간' : bk.window === 'weekly' ? '주간' : bk.name,
      usedPct: round1((1 - Number(bk.remaining_fraction)) * 100),
      resetsAt: bk.reset_time ? Date.parse(bk.reset_time) : null,
    }));
    if (!windows.length) throw new Error('사용량 구간이 없습니다');
    return { plan: null, windows, note: g.name };
  },
  async grok(bins, cwd) {
    try {
      const res = await rpcOnce(bins.grok, ['agent', '--no-leader', 'stdio'], [
        { method: 'initialize', params: { protocolVersion: 1, clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false } } },
        { method: 'authenticate', params: { methodId: 'cached_token' } },
        { method: '_x.ai/billing', params: {} },
      ], { cwd, timeoutMs: 40000 });
      const b = res[2] || {};
      const c = b.config;
      if (!c || c.creditUsagePercent == null) throw new Error('사용량 데이터가 없습니다');
      const type = c.currentPeriod?.type || '';
      const label = /WEEK/.test(type) ? '주간 크레딧' : /MONTH/.test(type) ? '월간 크레딧' : '크레딧';
      const end = c.currentPeriod?.end || c.billingPeriodEnd;
      return {
        plan: b.subscription_tier || null,
        windows: [{ label, usedPct: Number(c.creditUsagePercent), resetsAt: end ? Date.parse(end) : null }],
        note: null,
      };
    } catch {
      // Grok 2.x는 ACP _x.ai/billing을 외부 클라이언트에 노출하지 않는다(Method not found).
      // 공식 CLI 표면인 `grok usage --json`으로 폴백한다.
      const out = await runText(bins.grok, ['usage', '--json'], { cwd, timeoutMs: 30000 });
      const j = JSON.parse(out.slice(out.indexOf('{')));
      const used = Number(j.usedPercent ?? j.used_percent ?? j.creditUsagePercent);
      if (!Number.isFinite(used)) throw new Error('사용량 데이터가 없습니다');
      const period = String(j.period || '');
      const label = /week/i.test(period) ? '주간 크레딧' : /month/i.test(period) ? '월간 크레딧' : '크레딧';
      const end = j.resetsAt || j.resetAt || j.resets_at || null;
      return {
        plan: j.plan || null,
        windows: [{ label, usedPct: round1(used), resetsAt: end ? Date.parse(end) : null }],
        note: null,
      };
    }
  },
  async claude() {
    return { plan: null, windows: [], note: '사용량은 Claude Code 안에서 /usage 로 확인하세요.' };
  },
};

export class UsageCache {
  constructor(cwd) {
    this.cwd = cwd;
    fs.mkdirSync(cwd, { recursive: true });
    this.latest = {};
    this.polling = false;
  }
  async refresh(ids) {
    // 동시 호출이면 진행 중 조회를 기다린 뒤 자기 조회를 실행한다 (낡은 값 반환 방지).
    if (this.inflight) { try { await this.inflight; } catch { /* 다음 조회 진행 */ } return this.refresh(ids); }
    const run = this._refresh(ids);
    this.inflight = run;
    try { return await run; } finally { if (this.inflight === run) this.inflight = null; }
  }
  async _refresh(ids) {
    this.polling = true;
    const bins = resolveBins();
    const cliOf = { chatgpt: 'codex', gemini: 'agy', claude: 'claude', grok: 'grok' };
    try {
      await Promise.all((ids || Object.keys(FETCHERS)).map(async (id) => {
        const at = Date.now();
        try {
          if (!bins[cliOf[id]]) throw new Error('CLI를 찾지 못했습니다');
          const snap = await FETCHERS[id](bins, this.cwd);
          this.latest[id] = { ok: true, at, ...snap };
        } catch (e) {
          this.latest[id] = { ...(this.latest[id] || {}), ok: false, errorAt: at, error: String(e.message || e).slice(0, 200) };
        }
      }));
    } finally { this.polling = false; }
    return this.view();
  }
  view() {
    const out = {};
    for (const [id, l] of Object.entries(this.latest)) {
      out[id] = {
        ok: l.ok, at: l.at, error: l.error, errorAt: l.errorAt, plan: l.plan, note: l.note,
        windows: (l.windows || []).map((w) => ({ ...w, remainingPct: round1(Math.max(0, 100 - w.usedPct)) })),
      };
    }
    return out;
  }
}
