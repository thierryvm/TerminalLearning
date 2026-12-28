// The test stack of Terminal Learning: the site, its own Supabase and one test
// account per role, in Docker, without any link to production. docker/README.md
//   node docker/stack.mjs up | test | accounts | status | stop | reset | remove
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const tmp = path.join(here, '.tmp'); // git-ignored: passwords of this computer's stack only
const envFile = path.join(tmp, 'site.env');

const CLI = 'supabase@3.8.0';
const PROJECT = 'terminal-learning-test';
const DB = `supabase_db_${PROJECT}`;
const SITE = `${PROJECT}-site`;
const SITE_URL = 'http://localhost:15320';
const API_URL = 'http://127.0.0.1:15321';
const MAIL_URL = 'http://localhost:15324';

/** Seeded by migrations 006 and 022b. The second name is the one rbac.integration.test.ts reads. */
const ACCOUNTS = [
  ['SUPERADMIN', 'SUPERADMIN', '11111111-1111-1111-1111-111111111101', 'test.superadmin', 'super admin'],
  ['INSTITUTIONADMIN', 'INST_ADMIN', '11111111-1111-1111-1111-111111111102', 'test.institutionadmin', 'admin of school A'],
  ['TEACHER', 'TEACHER', '11111111-1111-1111-1111-111111111103', 'test.teacher', 'teacher of school A'],
  ['PENDINGTEACHER', 'PENDING', '11111111-1111-1111-1111-111111111104', 'test.pendingt', 'teacher waiting for approval, A'],
  ['STUDENT', 'STUDENT', '11111111-1111-1111-1111-111111111105', 'test.student', 'student'],
  ['INSTITUTIONADMIN_B', '', '22222222-2222-2222-2222-222222222202', 'test.institutionadmin.b', 'admin of school B'],
  ['TEACHER_B', '', '22222222-2222-2222-2222-222222222203', 'test.teacher.b', 'teacher of school B'],
  ['PENDINGTEACHER_B', '', '22222222-2222-2222-2222-222222222204', 'test.pendingt.b', 'teacher waiting for approval, B'],
].map(([key, rbacKey, id, name, role]) => ({ key, rbacKey, id, role, email: `${name}@terminallearning.dev` }));

const step = (text) => console.log(`\n▸ ${text}`);
const docker = (args, options = {}) => execFileSync('docker', args, { encoding: 'utf8', maxBuffer: 64e6, ...options });
const dockerQuiet = (...args) => spawnSync('docker', args, { encoding: 'utf8' });

/**
 * Started from docker/, never from the root: the CLI reads the .env.local of its folder,
 * and a SUPABASE_* variable found there or in the shell replaces a setting of config.jsonc,
 * even the project it stops and erases.
 */
function supabase(...args) {
  const [command, options] = process.platform === 'win32' ? ['npx.cmd', { shell: true }] : ['npx', {}];
  const inherited = Object.entries(process.env).filter(([name]) => !/^SUPABASE_/i.test(name) || name === 'SUPABASE_INTERNAL_IMAGE_REGISTRY');
  const result = spawnSync(command, ['--yes', CLI, ...args, '--workdir', '.'], {
    cwd: here, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'],
    env: { ...Object.fromEntries(inherited), SUPABASE_PROJECT_ID: PROJECT, DO_NOT_TRACK: '1', SUPABASE_TELEMETRY_DISABLED: '1' }, ...options,
  });
  if (result.status !== 0) throw new Error(`supabase ${args[0]} failed\n${result.stdout ?? ''}`);
  return result.stdout;
}

const parseEnv = (text) => Object.fromEntries(
  text.split(/\r?\n/).filter((line) => /^[A-Z_0-9]+=/.test(line))
    .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1).replace(/^"|"$/g, '')]),
);

/** `once`: all or nothing, like a migration sent through the Management API. */
function sql(text, { once = false } = {}) {
  return docker(
    ['exec', '-i', DB, 'psql', '-U', 'postgres', '-d', 'postgres', '-qXAt', '-v', 'ON_ERROR_STOP=1', ...(once ? ['-1'] : []), '-f', '-'],
    { input: text, env: { ...process.env, PGOPTIONS: '' } },
  ).trim();
}

/** The emails of production, with links that open the local site. */
function writeEmails() {
  const from = path.join(root, 'supabase/email-templates');
  mkdirSync(path.join(tmp, 'emails'), { recursive: true });
  for (const file of readdirSync(from).filter((name) => name.endsWith('.html'))) {
    writeFileSync(path.join(tmp, 'emails', file), readFileSync(path.join(from, file), 'utf8').replaceAll('https://terminallearning.dev', SITE_URL));
  }
}

/** Replays the migrations not applied yet, in order, and remembers their content. */
function migrate() {
  sql(`create schema if not exists test_stack; revoke all on schema test_stack from public;
    create table if not exists test_stack.migrations (name text primary key, sha text not null);`);
  const applied = new Map(sql('select name, sha from test_stack.migrations').split('\n').filter(Boolean).map((row) => row.split('|')));
  const folder = path.join(root, 'supabase/migrations');
  let count = 0;
  for (const name of readdirSync(folder).filter((file) => file.endsWith('.sql')).sort()) {
    const text = readFileSync(path.join(folder, name), 'utf8').replaceAll('\r\n', '\n');
    const sha = createHash('sha256').update(text).digest('hex');
    if (applied.has(name)) {
      if (applied.get(name) !== sha) throw new Error(`${name} changed after it was applied here: node docker/stack.mjs reset`);
      continue;
    }
    // 011 and 012 have an ASSERT outside any block, which only PL/pgSQL understands.
    const runnable = `${text.replace(/^assert\b[^;]*;/gim, (check) => `do $check$ begin ${check} end $check$;`)}
      insert into test_stack.migrations values ('${name}', '${sha}');`;
    try {
      // Later files open their own transaction.
      sql(runnable, { once: !/^begin;/im.test(text) });
    } catch (error) {
      throw new Error(`migration ${name} failed (once corrected: node docker/stack.mjs reset)\n${error.stderr ?? error}`);
    }
    count++;
  }
  console.log(`${count} applied, ${applied.size} already there`);
}

/** The settings of this computer's stack, drawn once and kept until `remove`. */
function writeSettings(keys) {
  const old = existsSync(envFile) ? parseEnv(readFileSync(envFile, 'utf8')) : {};
  const password = old.TEST_USER_PASSWORD ?? randomBytes(15).toString('base64url');
  const settings = {
    VITE_SUPABASE_URL: API_URL,
    SUPABASE_INTERNAL_URL: `http://supabase_kong_${PROJECT}:8000`,
    VITE_SUPABASE_ANON_KEY: keys.ANON_KEY,
    VITE_AI_TUTOR_ENABLED: 'true',
    VERIFY_LESSON_SECRET: old.VERIFY_LESSON_SECRET ?? randomBytes(32).toString('hex'),
    VERIFY_LESSON_URL: `${SITE_URL}/api/verify-lesson`,
    TEST_USER_PASSWORD: password,
  };
  for (const { key, rbacKey, id, email } of ACCOUNTS) {
    Object.assign(settings, { [`TEST_${key}_EMAIL`]: email, [`TEST_${key}_PASSWORD`]: password, [`TEST_${key}_UUID`]: id });
    if (rbacKey) Object.assign(settings, { [`TEST_EMAIL_${rbacKey}`]: email, [`TEST_UUID_${rbacKey}`]: id });
  }
  writeFileSync(envFile, `${Object.entries(settings).map(([k, v]) => `${k}=${v}`).join('\n')}\n`, { mode: 0o600 });
  return settings;
}

async function openAccounts(settings, keys) {
  const secret = settings.VERIFY_LESSON_SECRET;
  sql(`do $$ declare existing uuid := (select id from vault.secrets where name = 'verify_lesson_hmac'); begin
    if existing is null then perform vault.create_secret('${secret}', 'verify_lesson_hmac');
    else perform vault.update_secret(existing, '${secret}'); end if; end $$;`);
  for (const { id, email } of ACCOUNTS) {
    // The Auth server hashes the password itself: a hash written by SQL is refused at sign-in.
    const response = await fetch(`${API_URL}/auth/v1/admin/users/${id}`, {
      method: 'PUT',
      headers: { apikey: keys.SERVICE_ROLE_KEY, Authorization: `Bearer ${keys.SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: settings.TEST_USER_PASSWORD }),
    });
    if (!response.ok) throw new Error(`password of ${email}: HTTP ${response.status} ${await response.text()}`);
  }
  console.log(`${ACCOUNTS.length} accounts ready`);
}

async function startSite() {
  const { HTTPS_PROXY: proxy, NODE_EXTRA_CA_CERTS: ca } = process.env;
  const imageId = () => dockerQuiet('image', 'inspect', '-f', '{{.Id}}', SITE).stdout.trim();
  const previous = imageId();
  docker(['build', '-f', 'docker/site.Dockerfile', '-t', SITE,
    ...(proxy ? ['--network', 'host', '--build-arg', `HTTPS_PROXY=${proxy}`] : []),
    ...(ca ? ['--secret', `id=ca,src=${ca}`] : []), '.'], { cwd: root, stdio: 'inherit' });
  dockerQuiet('rm', '-f', SITE);
  // The image it replaces would stay on the disk, without a name.
  if (previous && previous !== imageId()) dockerQuiet('rmi', previous);
  docker(['run', '-d', '--restart', 'unless-stopped', '--name', SITE, '--network', PROJECT, '--env-file', envFile, '-p', '127.0.0.1:15320:15320', SITE]);
  for (let i = 0; i < 60; i++) {
    if (await fetch(SITE_URL).then((r) => r.ok, () => false)) return;
    await wait(1000);
  }
  throw new Error(`the site does not answer: docker logs ${SITE}`);
}

function accounts() {
  if (!existsSync(envFile)) throw new Error('no stack yet: node docker/stack.mjs up');
  console.log(`\nSite    ${SITE_URL}\nEmails  ${MAIL_URL}\n\nPassword of every account (this computer only): ${parseEnv(readFileSync(envFile, 'utf8')).TEST_USER_PASSWORD}\n`);
  for (const { email, role } of ACCOUNTS) console.log(`  ${email.padEnd(46)} ${role}`);
}

async function up() {
  step('Database');
  writeEmails();
  // Ports of this network open on this computer only, not on the Wi-Fi around it.
  if (dockerQuiet('network', 'inspect', PROJECT).status !== 0) {
    docker(['network', 'create', '-o', 'com.docker.network.bridge.host_binding_ipv4=127.0.0.1', PROJECT]);
  }
  supabase('start', '--network-id', PROJECT);
  const keys = parseEnv(supabase('status', '-o', 'env'));
  step('Migrations');
  migrate();
  step('Test accounts');
  await openAccounts(writeSettings(keys), keys);
  step('Site');
  await startSite();
  accounts();
}

/** Erases this stack only: its containers, its volumes, its network. */
function erase() {
  dockerQuiet('rm', '-f', SITE);
  writeEmails();
  supabase('stop', '--no-backup');
  dockerQuiet('network', 'rm', PROJECT);
}

const commands = {
  up,
  accounts,
  reset: async () => { erase(); await up(); },
  stop: () => { dockerQuiet('rm', '-f', SITE); writeEmails(); supabase('stop'); console.log('Stopped, data kept.'); },
  remove: () => { erase(); dockerQuiet('rmi', SITE); rmSync(tmp, { recursive: true, force: true }); console.log('Removed.'); },
  status: () => docker(['ps', '-a', '--size', '--filter', `name=${PROJECT}`, '--format', 'table {{.Names}}\t{{.Status}}\t{{.Ports}}\t{{.Size}}'], { stdio: 'inherit' }),
  // One file at a time: they share the same accounts. The file left out reads the name
  // of the hosted project in the address of Supabase, and a local address has none.
  test: () => docker(['exec', '-e', `VITE_SUPABASE_URL=http://supabase_kong_${PROJECT}:8000`, SITE,
    'npx', 'vitest', 'run', '--no-file-parallelism', '--exclude', '**/supportScreenshotUrlConstraint*', 'integration.test'], { stdio: 'inherit' }),
};

const command = commands[process.argv[2]];
if (!command) {
  console.log(`node docker/stack.mjs ${Object.keys(commands).join(' | ')}`);
  process.exit(1);
}
if (dockerQuiet('info').status !== 0) {
  console.error('Docker does not answer: start Docker Desktop first.');
  process.exit(1);
}
try {
  await command();
} catch (error) {
  console.error(`\n✗ ${error.message}`);
  process.exit(1);
}
