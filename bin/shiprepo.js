#!/usr/bin/env node
// ShipRepo CLI — a thin client for the ShipRepo API.
// Auth via SHIPREPO_TOKEN env var (sr_... or sr_demo_...). Get one at https://cp.shiprepo.com/tokens.html
// or claim a demo token with: shiprepo demo-token <email>

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const VERSION = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'package.json'), 'utf8')).version;
const API = process.env.SHIPREPO_API || 'https://api.shiprepo.com/v1';
const TOKEN = process.env.SHIPREPO_TOKEN;

function usage() {
  console.log(`shiprepo v${VERSION}
  shiprepo fix <repo_url> <prompt...>      run a fix task end-to-end
  shiprepo scaffold <brief...>             scaffold a marketing site (no repo needed)
  shiprepo status <task_id>                one-shot status
  shiprepo stream <task_id>                stream logs live (SSE)
  shiprepo demo-token <email>              claim a free demo token (2 tasks, no signup)
  shiprepo tokens list                     list your tokens
  shiprepo limits                          show your plan limits + usage

env: SHIPREPO_TOKEN (required for most commands) · SHIPREPO_API (override, default prod)
docs: https://shiprepo.com/api.html`);
}

async function call(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  const r = await fetch(API + path, { ...opts, headers });
  if (r.status === 401) { console.error('Unauthorized. Set SHIPREPO_TOKEN (https://cp.shiprepo.com/tokens.html).'); process.exit(2); }
  if (!r.ok) { console.error(`HTTP ${r.status}: ${await r.text()}`); process.exit(3); }
  return r;
}

async function cmd_fix(repo, ...promptParts) {
  if (!repo || !promptParts.length) { console.error('usage: shiprepo fix <repo_url> <prompt...>'); process.exit(1); }
  const r = await call('/tasks', { method: 'POST', body: JSON.stringify({ repo_url: repo, prompt: promptParts.join(' ') }) });
  const task = await r.json();
  console.log('queued', task.id);
  await cmd_stream(task.id);
}

async function cmd_scaffold(...briefParts) {
  if (!briefParts.length) { console.error('usage: shiprepo scaffold <brief...>'); process.exit(1); }
  const r = await call('/tasks', { method: 'POST', body: JSON.stringify({ task_type: 'scaffold', prompt: briefParts.join(' ') }) });
  const task = await r.json();
  console.log('queued scaffold task', task.id);
  await cmd_stream(task.id);
}

async function cmd_status(id) {
  if (!id) { console.error('usage: shiprepo status <task_id>'); process.exit(1); }
  const r = await call('/tasks/' + id);
  const { task } = await r.json();
  console.log(JSON.stringify({ id: task.id, status: task.status, mode: task.mode, pr_url: task.pr_url, deployed_url: task.deployed_url, cost_usd: task.cost_usd }, null, 2));
}

async function cmd_stream(id) {
  if (!id) { console.error('usage: shiprepo stream <task_id>'); process.exit(1); }
  const r = await fetch(`${API}/tasks/${id}/logs/stream`, { headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'text/event-stream' } });
  if (!r.ok) { console.error(`stream failed: ${r.status}`); process.exit(3); }
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const parts = buf.split('\n\n');
    buf = parts.pop() || '';
    for (const p of parts) {
      const event = (p.match(/^event: (.+)$/m) || [])[1];
      const data = (p.match(/^data: (.+)$/m) || [])[1];
      if (!event || !data) continue;
      try {
        const d = JSON.parse(data);
        if (event === 'log') console.log(`· ${d.step}: ${d.status}`);
        else if (event === 'state' && d.pr_url) console.log('PR:', d.pr_url);
        else if (event === 'state' && d.deployed_url) console.log('live:', d.deployed_url);
        else if (event === 'end') { console.log('done:', d.status); process.exit(d.status === 'done' ? 0 : 1); }
      } catch {}
    }
  }
}

async function cmd_demo(email) {
  if (!email) { console.error('usage: shiprepo demo-token <email>'); process.exit(1); }
  const r = await fetch(`${API}/demo/token`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
  const j = await r.json();
  if (!r.ok) { console.error('failed:', j.error); process.exit(3); }
  console.log('Token (save it — not shown again):');
  console.log(j.token);
  console.log('\nexport SHIPREPO_TOKEN=' + j.token);
}

async function cmd_tokens(sub) {
  if (sub !== 'list') { console.error('usage: shiprepo tokens list'); process.exit(1); }
  const r = await call('/me/tokens');
  const rows = await r.json();
  for (const t of rows) console.log(`${t.prefix}… ${t.name || ''} · last used ${t.last_used || 'never'}${t.revoked_at ? ' · REVOKED' : ''}`);
}

async function cmd_limits() {
  const r = await call('/tasks/limits');
  console.log(JSON.stringify(await r.json(), null, 2));
}

const [cmd, ...args] = process.argv.slice(2);
const map = { fix: cmd_fix, scaffold: cmd_scaffold, status: cmd_status, stream: cmd_stream, 'demo-token': cmd_demo, tokens: cmd_tokens, limits: cmd_limits };
if (!cmd || !map[cmd]) { usage(); process.exit(cmd ? 1 : 0); }
try { await map[cmd](...args); } catch (e) { console.error(e.message || e); process.exit(3); }
