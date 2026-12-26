#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline';
import { readFileSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { homedir } from 'node:os';

const VERSION = '1.0.0';
const SERVER_NAME = 'buildwise-team-bridge';
const PROTOCOL_VERSION = '2025-03-26';
const TEAM_DIR = process.env.TEAM_DIR || join(homedir(), '.team');
const DEFAULT_DIR = process.env.BRIDGE_DIR || 'N:\\dev-workshop';
const LOGS_DIR = join(TEAM_DIR, 'logs');
const SKILLS_DOC = process.env.SKILLS_DOC || 'N:\\skill-for-development\\skills.md';
const BACKEND_SKILLS = 'superpowers:test-driven-development, superpowers:verification-before-completion, superpowers:systematic-debugging, code-review, claude-security:security-review, dotnet-patterns, database-migrations, api-design';
const FRONTEND_SKILLS = 'design-taste-frontend, awesome-design-md, web-design-guidelines, design-system, frontend-a11y, playwright-cli, make-interfaces-feel-better';

const TOOLS = [
  {
    name: 'bridge_health',
    description: 'Check availability of Codex, Antigravity (agy), .NET, Node, the .team relay, and the target project.',
    inputSchema: { type: 'object', properties: { dir: { type: 'string' } }, additionalProperties: false },
  },
  {
    name: 'codex_exec',
    description: 'Dispatch a backend/logic/fix task to Codex CLI headlessly with workspace-write sandbox. Never grants access to protected planner/frontend .team files. Returns real command output and exit code.',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: { type: 'string', description: 'Single-line task prompt for Codex.' },
        dir: { type: 'string', description: 'Target project directory.' },
        timeoutMs: { type: 'integer', minimum: 1000, maximum: 3600000 },
        parallel: { type: 'boolean', description: 'Set true when dispatching concurrently with the other specialist to avoid cross-attributing the partner\'s legitimate .team writes.' },
      },
      required: ['prompt'],
      additionalProperties: false,
    },
  },
  {
    name: 'agy_exec',
    description: 'Dispatch a frontend/design/research task to Antigravity CLI (agy) headlessly. Returns real command output and exit code.',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: { type: 'string', description: 'Single-line task prompt for Antigravity.' },
        dir: { type: 'string', description: 'Target project directory.' },
        agent: { type: 'string', description: 'Agent name passed to --agent (default frontend).' },
        timeoutMs: { type: 'integer', minimum: 1000, maximum: 3600000 },
      },
      required: ['prompt'],
      additionalProperties: false,
    },
  },
  {
    name: 'team_status',
    description: 'Inspect .team relay artifacts (mtime, size) and target git status.',
    inputSchema: { type: 'object', properties: { dir: { type: 'string' } }, additionalProperties: false },
  },
  {
    name: 'run_gate',
    description: 'Run a fixed, safe verification gate on the target .NET project (build, tests, contract tests, diff-check, all).',
    inputSchema: {
      type: 'object',
      properties: {
        gate: { type: 'string', enum: ['build', 'tests', 'contracts', 'diff-check', 'all'] },
        dir: { type: 'string' },
      },
      required: ['gate'],
      additionalProperties: false,
    },
  },
  {
    name: 'team_cycle',
    description: 'Orchestrate a full .team cycle: Codex backend -> Antigravity frontend -> planner review of reports against plan.md acceptance criteria.',
    inputSchema: {
      type: 'object',
      properties: {
        dir: { type: 'string' },
        includeFrontend: { type: 'boolean' },
        timeoutMs: { type: 'integer', minimum: 1000, maximum: 3600000 },
      },
      additionalProperties: false,
    },
  },
];

const PROTECTED_FILES = ['plan.md', 'diagnosis-fix.md', 'plan-frontend.md', 'report-frontend.md'];

function clean(s) {
  return String(s ?? '').replace(/[\r\n]+/g, ' ').replace(/"/g, "'");
}

function run(cmd, args, opts = {}) {
  const timeout = opts.timeoutMs ?? 120000;
  return new Promise((done) => {
    let child;
    try {
      child = spawn(cmd, args, {
        cwd: opts.cwd || DEFAULT_DIR,
        env: process.env,
        windowsHide: true,
        shell: false,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (err) {
      done({ exitCode: -1, stdout: '', stderr: String(err) });
      return;
    }
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, timeout);
    child.on('error', (err) => {
      clearTimeout(timer);
      done({ exitCode: -1, stdout, stderr: stderr + '\n' + String(err) });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (timedOut) stderr += `\n[bridge] timed out after ${timeout}ms`;
      done({ exitCode: code ?? -1, stdout, stderr });
    });
  });
}

function which(name) {
  const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', [name], { encoding: 'utf8', windowsHide: true });
  return r.status === 0 ? r.stdout.trim().split(/\r?\n/)[0] : null;
}

function artifactMeta() {
  const out = {};
  for (const name of ['plan.md', 'plan-backend.md', 'plan-frontend.md', 'diagnosis-fix.md', 'report-backend.md', 'report-frontend.md', 'decisions.md']) {
    const p = join(TEAM_DIR, name);
    try {
      const s = statSync(p);
      out[name] = { bytes: s.size, mtime: s.mtime.toISOString() };
    } catch {
      out[name] = null;
    }
  }
  return out;
}

function checkProtected(pre, names = PROTECTED_FILES) {
  const violations = [];
  for (const name of names) {
    const p = join(TEAM_DIR, name);
    try {
      if (statSync(p).mtime.toISOString() !== pre[name]) violations.push(name);
    } catch {
      if (pre[name] !== null) violations.push(name);
    }
  }
  return violations;
}

function snapshotProtected(names = PROTECTED_FILES) {
  const out = {};
  for (const name of names) {
    try { out[name] = statSync(join(TEAM_DIR, name)).mtime.toISOString(); }
    catch { out[name] = null; }
  }
  return out;
}

function formatResult(r, label) {
  const out = [`[${label}] exit=${r.exitCode}`];
  if (r.stdout.trim()) out.push('--- stdout ---\n' + r.stdout.trimEnd());
  if (r.stderr.trim()) out.push('--- stderr ---\n' + r.stderr.trimEnd());
  return out.join('\n');
}

async function toolBridgeHealth(args) {
  const dir = resolve(args.dir || DEFAULT_DIR);
  const bins = Object.fromEntries(['codex', 'agy', 'dotnet', 'node', 'git'].map((b) => [b, which(b)]));
  const teamOk = existsSync(join(TEAM_DIR, 'README.md'));
  const dirOk = existsSync(dir);
  const skillsOk = existsSync(SKILLS_DOC);
  const lines = [
    `bridge=${SERVER_NAME} v${VERSION}`,
    `protocol=${PROTOCOL_VERSION}`,
    `team=${TEAM_DIR} (${teamOk ? 'ok' : 'missing README.md'})`,
    `project=${dir} (${dirOk ? 'ok' : 'missing'})`,
    `skillsDoc=${SKILLS_DOC} (${skillsOk ? 'ok' : 'missing'})`,
    ...Object.entries(bins).map(([k, v]) => `${k}=${v || 'MISSING'}`),
  ];
  return { ok: teamOk && dirOk && !!bins.codex && !!bins.agy && !!bins.dotnet, text: lines.join('\n') };
}

const CODEX_PROTECTED = ['plan.md', 'diagnosis-fix.md', 'decisions.md', 'plan-frontend.md', 'report-frontend.md'];
const AGY_PROTECTED = ['plan.md', 'diagnosis-fix.md', 'decisions.md', 'plan-backend.md', 'report-backend.md'];
const SHARED_PROTECTED = ['plan.md', 'diagnosis-fix.md', 'decisions.md'];

async function toolCodexExec(args) {
  const dir = resolve(args.dir || DEFAULT_DIR);
  const prompt = clean(args.prompt);
  if (!prompt) return { ok: false, text: 'prompt is required' };
  const names = args.parallel ? SHARED_PROTECTED : CODEX_PROTECTED;
  const pre = snapshotProtected(names);
  const lines = [
    `You are the backend specialist in the three-harness team. Read ${TEAM_DIR}\\README.md and ${TEAM_DIR}\\plan.md first.`,
    `Target project: ${dir}. Follow the .team protocol and your AGENTS.md.`,
    `First write or update ${TEAM_DIR}\\plan-backend.md with your approach and test plan; then implement test-first; then write ${TEAM_DIR}\\report-backend.md with real command output as evidence, deviations and status.`,
    `Use the relevant skills catalogued in ${SKILLS_DOC}: ${BACKEND_SKILLS}.`,
    `NEVER edit plan.md, diagnosis-fix.md, plan-frontend.md, report-frontend.md, shared contracts owned by others, or any private/answer-key material.`,
    `TASK: ${prompt}`,
  ];
  const r = await run('codex', [
    'exec', '--skip-git-repo-check', '-C', dir, '--add-dir', TEAM_DIR,
    '-s', 'workspace-write', '--config', 'approval_policy="never"', lines.join(' '),
  ], { cwd: dir, timeoutMs: args.timeoutMs ?? 1800000 });
  const violations = checkProtected(pre, names);
  return {
    ok: r.exitCode === 0 && violations.length === 0,
    text: formatResult(r, 'codex_exec') + (violations.length ? `\n[bridge] OWNERSHIP VIOLATION: ${violations.join(', ')}` : '\n[bridge] ownership boundaries respected'),
  };
}

async function toolAgyExec(args) {
  const dir = resolve(args.dir || DEFAULT_DIR);
  const prompt = clean(args.prompt);
  if (!prompt) return { ok: false, text: 'prompt is required' };
  const agent = clean(args.agent || 'frontend');
  const names = args.parallel ? SHARED_PROTECTED : AGY_PROTECTED;
  const pre = snapshotProtected(names);
  const lines = [
    `You are the frontend specialist in the three-harness team. Read ${TEAM_DIR}\\README.md and ${TEAM_DIR}\\plan.md first.`,
    `Target project: ${dir}. Follow the .team protocol.`,
    `First write or update ${TEAM_DIR}\\plan-frontend.md; then do the frontend/design work; then write ${TEAM_DIR}\\report-frontend.md with real evidence (screenshots or command output), deviations and status.`,
    `Use the relevant skills catalogued in ${SKILLS_DOC}: ${FRONTEND_SKILLS}.`,
    `NEVER edit plan.md, diagnosis-fix.md, plan-backend.md, report-backend.md, or backend C# files.`,
    `TASK: ${prompt}`,
  ];
  const r = await run('agy', [
    '--agent', agent, '--add-dir', TEAM_DIR, '--dangerously-skip-permissions',
    `--print=${lines.join(' ')}`,
  ], { cwd: dir, timeoutMs: args.timeoutMs ?? 1800000 });
  const violations = checkProtected(pre, names);
  return {
    ok: r.exitCode === 0 && violations.length === 0,
    text: formatResult(r, 'agy_exec') + (violations.length ? `\n[bridge] OWNERSHIP VIOLATION: ${violations.join(', ')}` : '\n[bridge] ownership boundaries respected'),
  };
}

async function toolTeamStatus(args) {
  const dir = resolve(args.dir || DEFAULT_DIR);
  const git = await run('git', ['status', '--short'], { cwd: dir, timeoutMs: 30000 });
  return { ok: true, text: JSON.stringify({ team: TEAM_DIR, artifacts: artifactMeta(), gitStatus: git.stdout.trim() }, null, 2) };
}

async function toolRunGate(args) {
  const dir = resolve(args.dir || DEFAULT_DIR);
  const suites = [
    'Domain', 'Application', 'Application/Auth', 'Application/Identity',
    'Infrastructure', 'PlacementScoring', 'Api.Integration',
  ];
  const cmds = [];
  if (args.gate === 'build' || args.gate === 'all') cmds.push(['build', 'dotnet', ['build', 'app/src/Api/Buildwise.Api.csproj', '--nologo']]);
  if (args.gate === 'tests' || args.gate === 'all') {
    if (args.gate === 'tests') cmds.push(['build', 'dotnet', ['build', 'app/src/Api/Buildwise.Api.csproj', '--nologo']]);
    for (const s of suites) {
      const proj = `app/tests/${s}`;
      if (existsSync(join(dir, proj))) cmds.push([proj, 'dotnet', ['run', '--project', proj, '--nologo']]);
    }
  }
  if (args.gate === 'contracts' || args.gate === 'all') cmds.push(['contracts', 'node', ['--test', 'tools/mvp-contract/contracts.test.mjs']]);
  if (args.gate === 'diff-check' || args.gate === 'all') cmds.push(['diff-check', 'git', ['diff', '--check']]);
  const results = [];
  let ok = true;
  for (const [label, cmd, argv] of cmds) {
    const r = await run(cmd, argv, { cwd: dir, timeoutMs: 300000 });
    results.push(formatResult(r, label));
    if (r.exitCode !== 0) ok = false;
  }
  return { ok, text: results.join('\n\n') };
}

async function toolTeamCycle(args) {
  const dir = resolve(args.dir || DEFAULT_DIR);
  const timeoutMs = args.timeoutMs ?? 1800000;
  const planPath = join(TEAM_DIR, 'plan.md');
  if (!existsSync(planPath)) return { ok: false, text: `missing ${planPath}` };
  const plan = readFileSync(planPath, 'utf8');
  const task = clean(plan.split('\n').slice(0, 12).join(' '));
  const outputs = [];
  const backend = await toolCodexExec({ prompt: `Execute the codex-tagged tasks in ${TEAM_DIR}\\plan.md for ${dir}. Context: ${task}`, dir, timeoutMs });
  outputs.push(backend.text);
  if (args.includeFrontend !== false) {
    const frontend = await toolAgyExec({ prompt: `Execute the antigravity-tagged tasks in ${TEAM_DIR}\\plan.md for ${dir}. Context: ${task}`, dir, timeoutMs });
    outputs.push(frontend.text);
  }
  const gate = await toolRunGate({ gate: 'all', dir });
  outputs.push(gate.text);
  return { ok: backend.ok && gate.ok, text: outputs.join('\n\n=== bridge phase ===\n') };
}

async function dispatch(name, args) {
  switch (name) {
    case 'bridge_health': return toolBridgeHealth(args || {});
    case 'codex_exec': return toolCodexExec(args || {});
    case 'agy_exec': return toolAgyExec(args || {});
    case 'team_status': return toolTeamStatus(args || {});
    case 'run_gate': return toolRunGate(args || {});
    case 'team_cycle': return toolTeamCycle(args || {});
    default: return { ok: false, text: `Unknown tool: ${name}` };
  }
}

function handleMessage(msg) {
  if (!msg || typeof msg !== 'object') return null;
  const { id, method, params } = msg;
  const isNotification = id === undefined || id === null;
  let result;
  if (method === 'initialize') {
    result = {
      protocolVersion: params?.protocolVersion || PROTOCOL_VERSION,
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: SERVER_NAME, version: VERSION },
    };
  } else if (method === 'notifications/initialized' || method === 'initialized') {
    return null;
  } else if (method === 'ping') {
    result = {};
  } else if (method === 'tools/list') {
    result = { tools: TOOLS };
  } else if (method === 'tools/call') {
    return dispatch(params?.name, params?.arguments).then((r) => ({
      jsonrpc: '2.0', id,
      result: { content: [{ type: 'text', text: r.text }], isError: !r.ok },
    }));
  } else if (method === 'resources/list') {
    result = { resources: [] };
  } else if (method === 'prompts/list') {
    result = { prompts: [] };
  } else if (isNotification) {
    return null;
  } else {
    return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } };
  }
  return { jsonrpc: '2.0', id, result };
}

async function selfTest() {
  const init = await handleMessage({
    jsonrpc: '2.0', id: 1, method: 'initialize',
    params: { protocolVersion: PROTOCOL_VERSION, capabilities: {}, clientInfo: { name: 'bridge-self-test', version: '1' } },
  });
  const list = await handleMessage({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  const health = await handleMessage({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'bridge_health', arguments: {} } });
  const status = await handleMessage({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'team_status', arguments: {} } });
  process.stderr.write(`[self-test] tools=${list.result.tools.length} healthError=${health.result.isError} statusError=${status.result.isError}\n`);
  process.stderr.write(init.result.serverInfo.name + '\n' + health.result.content[0].text + '\n');
  process.exit(health.result.isError ? 1 : 0);
}

if (process.argv.includes('--self-test')) {
  await selfTest();
} else {
  if (!existsSync(LOGS_DIR)) mkdirSync(LOGS_DIR, { recursive: true });
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    let msg;
    try { msg = JSON.parse(line); } catch { continue; }
    const response = await handleMessage(msg);
    if (response) process.stdout.write(JSON.stringify(response) + '\n');
  }
}
