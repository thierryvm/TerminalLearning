// The test stack of Terminal Learning: the site, its own Supabase and one test
// account per role, in Docker, without any link to production. docker/README.md
//   node docker/stack.mjs up | test | accounts | status | stop | reset | remove
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const tmp = path.join(here, '.tmp'); // git-ignored: secrets of this computer's stack only
const envFile = path.join(tmp, 'stack.env');

const PROJECT = 'terminal-learning-test';
const IMAGE = `${PROJECT}-site`;
const SITE_URL = 'http://localhost:15320';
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
const docker = (args, options = {}) => execFileSync('docker', args, { cwd: root, encoding: 'utf8', stdio: 'inherit', ...options });
const dockerQuiet = (...args) => spawnSync('docker', args, { encoding: 'utf8' });
/** The project and the files are always named, so that no variable of the shell can change the target. */
const compose = (args, options) => docker(['compose', '-p', PROJECT, '-f', path.join(here, 'compose.yml'), '--env-file', envFile, ...args], options);

/** Local connections of the database container need no password for `supabase_admin`. */
function sql(text, { user = 'postgres', once = false } = {}) {
  return compose(
    ['exec', '-T', 'db', 'psql', '-U', user, '-h', user === 'postgres' ? '127.0.0.1' : '/var/run/postgresql', '-d', 'postgres', '-qXAt', '-v', 'ON_ERROR_STOP=1', ...(once ? ['-1'] : []), '-f', '-'],
    { input: text, stdio: 'pipe', maxBuffer: 64e6 },
  ).trim();
}

const parseEnv = (text) => Object.fromEntries(
  text.split(/\r?\n/).filter(Boolean).map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
);

/** A key of this stack's Supabase, valid ten years. */
function sign(role, secret) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const body = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ iss: PROJECT, role, iat: now, exp: now + 315_360_000 })}`;
  return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`;
}

/** The secrets of this computer's stack, drawn once and kept until `remove`. */
function readSettings() {
  if (existsSync(envFile)) return parseEnv(readFileSync(envFile, 'utf8'));
  const random = () => randomBytes(32).toString('hex');
  const jwtSecret = random();
  const password = randomBytes(15).toString('base64url');
  const settings = {
    STACK_DB_PASSWORD: random(),
    STACK_JWT_SECRET: jwtSecret,
    STACK_SERVICE_KEY: sign('service_role', jwtSecret),
    VITE_SUPABASE_URL: SITE_URL,
    VITE_SUPABASE_ANON_KEY: sign('anon', jwtSecret),
    VITE_AI_TUTOR_ENABLED: 'true',
    VERIFY_LESSON_SECRET: random(),
    VERIFY_LESSON_URL: `${SITE_URL}/api/verify-lesson`,
    TEST_USER_PASSWORD: password,
  };
  for (const { key, rbacKey, id, email } of ACCOUNTS) {
    Object.assign(settings, { [`TEST_${key}_EMAIL`]: email, [`TEST_${key}_PASSWORD`]: password, [`TEST_${key}_UUID`]: id });
    if (rbacKey) Object.assign(settings, { [`TEST_EMAIL_${rbacKey}`]: email, [`TEST_UUID_${rbacKey}`]: id });
  }
  mkdirSync(tmp, { recursive: true });
  writeFileSync(envFile, `${Object.entries(settings).map(([name, value]) => `${name}=${value}`).join('\n')}\n`, { mode: 0o600 });
  return settings;
}

function buildSite() {
  const { HTTPS_PROXY: proxy, NODE_EXTRA_CA_CERTS: ca } = process.env;
  const imageId = () => dockerQuiet('image', 'inspect', '-f', '{{.Id}}', IMAGE).stdout.trim();
  const previous = imageId();
  docker(['build', '-f', 'docker/site.Dockerfile', '-t', IMAGE,
    ...(proxy ? ['--network', 'host', '--build-arg', `HTTPS_PROXY=${proxy}`] : []),
    ...(ca ? ['--secret', `id=ca,src=${ca}`] : []), '.']);
  return () => {
    // The image it replaces would stay on the disk, without a name.
    if (previous && previous !== imageId()) dockerQuiet('rmi', previous);
  };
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
      // All or nothing, as when sent to production; later files open their own transaction.
      sql(runnable, { once: !/^begin;/im.test(text) });
    } catch (error) {
      throw new Error(`migration ${name} failed, nothing of it was kept (once corrected: node docker/stack.mjs up)\n${error.stderr ?? error}`);
    }
    count++;
  }
  console.log(`${count} applied, ${applied.size} already there`);
}

async function openAccounts(settings) {
  const secret = settings.VERIFY_LESSON_SECRET;
  sql(`do $$ declare existing uuid := (select id from vault.secrets where name = 'verify_lesson_hmac'); begin
    if existing is null then perform vault.create_secret('${secret}', 'verify_lesson_hmac');
    else perform vault.update_secret(existing, '${secret}'); end if; end $$;`);
  for (const { id, email } of ACCOUNTS) {
    // The Auth server hashes the password itself: a hash written by SQL is refused at sign-in.
    const response = await fetch(`${SITE_URL}/auth/v1/admin/users/${id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${settings.STACK_SERVICE_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: settings.TEST_USER_PASSWORD }),
    });
    if (!response.ok) throw new Error(`password of ${email}: HTTP ${response.status} ${await response.text()}`);
  }
  console.log(`${ACCOUNTS.length} accounts ready`);
}

function accounts() {
  console.log(`\nSite    ${SITE_URL}\nEmails  ${MAIL_URL}\n\nPassword of every account (this computer only): ${readSettings().TEST_USER_PASSWORD}\n`);
  for (const { email, role } of ACCOUNTS) console.log(`  ${email.padEnd(46)} ${role}`);
}

async function up() {
  const settings = readSettings();
  step('Site');
  const removePrevious = buildSite();
  step('Services');
  compose(['up', '-d', '--wait', 'db']);
  // The other services sign in to the database with the password of this computer.
  sql(['postgres', 'authenticator', 'supabase_auth_admin', 'supabase_storage_admin']
    .map((role) => `alter role ${role} with password '${settings.STACK_DB_PASSWORD}';`).join('\n'), { user: 'supabase_admin' });
  try {
    compose(['up', '-d', '--wait', '--remove-orphans']);
  } catch {
    // For instance a first start cut while the database was being created.
    throw new Error('a service did not start. If a second `up` fails too: node docker/stack.mjs reset (erases the data of the stack)');
  }
  removePrevious();
  step('Migrations');
  migrate();
  step('Test accounts');
  await openAccounts(settings);
  accounts();
}

/** Erases this stack only: its containers, its volumes, its network. */
const erase = () => compose(['down', '--volumes', '--remove-orphans']);

const commands = {
  up,
  accounts,
  reset: async () => { erase(); await up(); },
  stop: () => { compose(['down']); console.log('Stopped, data kept.'); },
  remove: () => { erase(); dockerQuiet('rmi', IMAGE); rmSync(tmp, { recursive: true, force: true }); console.log('Removed.'); },
  status: () => compose(['ps', '-a', '--format', 'table {{.Name}}\t{{.Status}}\t{{.Ports}}']),
  // One file at a time: they share the same accounts. The file left out reads the name
  // of the hosted project in the address of Supabase, and a local address has none.
  test: () => compose(['exec', '-T', 'site', 'npx', 'vitest', 'run', '--no-file-parallelism',
    '--exclude', '**/supportScreenshotUrlConstraint*', 'integration.test']),
};

const command = commands[process.argv[2]];
if (!command) {
  console.log(`node docker/stack.mjs ${Object.keys(commands).join(' | ')}`);
  process.exit(1);
}
const engine = dockerQuiet('version', '-f', '{{.Server.Version}}');
if (engine.status !== 0) {
  console.error('Docker does not answer: start Docker Desktop first.');
  process.exit(1);
}
if (Number.parseInt(engine.stdout, 10) < 28) {
  console.error(`Docker ${engine.stdout.trim()} is too old: before 28, the network around the computer can reach the stack.`);
  process.exit(1);
}
try {
  readSettings(); // every Compose command reads the file
  await command();
} catch (error) {
  console.error(`\n✗ ${error.message}`);
  process.exit(1);
}
