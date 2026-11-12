// End-to-end API tests: real Express app + real MongoDB + real Socket.io.
// Run with:  npm test      (needs a running MongoDB, see TEST_MONGO_URI below)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { setTimeout as sleep } from 'node:timers/promises';
import mongoose from 'mongoose';
import { io as connect } from 'socket.io-client';

// Tests use their OWN database and wipe it. Never point this at real data.
process.env.MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/codealpha_pm_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-test-secret-test-secret';
process.env.NODE_ENV = 'test';
const dbName = new URL(process.env.MONGO_URI).pathname.replace('/', '');
if (!dbName.endsWith('_test')) throw new Error(`Refusing to run: database "${dbName}" must end with _test`);

const { default: app } = await import('../src/app.js');
const { initSocket } = await import('../src/sockets/socket.js');
const { default: User } = await import('../src/models/User.js');
const { default: Task } = await import('../src/models/Task.js');
const { default: Comment } = await import('../src/models/Comment.js');

const PW = 'Test@12345';
let server, base, port;
const s = {}; // shared state between the steps below

const api = async (method, path, token, body) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, ...json };
};
const register = async (name, email) => {
  const r = await api('POST', '/auth/register', null, { name, email, password: PW });
  assert.equal(r.status, 201);
  return { token: r.token, id: r.user.id };
};

before(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.connection.dropDatabase();
  await User.init(); // make sure the unique email index exists
  server = http.createServer(app);
  initSocket(server);
  await new Promise((resolve) => server.listen(0, resolve));
  port = server.address().port;
  base = `http://127.0.0.1:${port}/api`;
});

after(async () => {
  s.sock?.close();
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});

test('auth: register, validation rules, login, token types', async () => {
  const ali = await register('Ali Khan', 'Ali.Owner@Gmail.com');
  s.ali = ali;
  s.sara = await register('Sara Ahmed', 'sara.member@gmail.com');
  s.omar = await register('Omar Raza', 'omar.outsider@gmail.com');

  let r = await api('POST', '/auth/register', null, { name: 'Ali', email: 'ali.owner@gmail.com', password: PW });
  assert.equal(r.status, 409, 'duplicate email (case-insensitive)');
  r = await api('POST', '/auth/register', null, { name: 'Bob', email: 'bob@yahoo.com', password: PW });
  assert.equal(r.status, 400);
  assert.match(r.message, /@gmail\.com/);
  for (const weak of ['Ab1!', 'alllowercase1!', 'ALLUPPERCASE1!', 'NoNumbers!!', 'NoSpecial123']) {
    r = await api('POST', '/auth/register', null, { name: 'Bob', email: 'bob@gmail.com', password: weak });
    assert.equal(r.status, 400, `weak password rejected: ${weak}`);
  }

  r = await api('POST', '/auth/login', null, { email: 'ali.owner@gmail.com', password: 'Wrong@1234' });
  assert.equal(r.status, 401);
  await User.create({ name: 'Old', email: 'old@test.com', password: '123456' });
  r = await api('POST', '/auth/login', null, { email: 'old@test.com', password: '123456' });
  assert.equal(r.status, 200, 'old accounts can still log in');

  r = await api('GET', '/auth/me', ali.token);
  assert.equal(r.user.email, 'ali.owner@gmail.com');
  assert.equal((await api('GET', '/auth/me')).status, 401);

  // socket tokens are short-lived and can NOT be used for normal API calls
  r = await api('GET', '/auth/socket-token', ali.token);
  assert.equal(r.status, 200);
  assert.equal((await api('GET', '/auth/me', r.token)).status, 401);
});

test('api responses are never cacheable', async () => {
  const r = await api('GET', '/health');
  assert.equal(r.headers.get('cache-control'), 'no-store');
});

test('projects and members: roles and permissions', async () => {
  let r = await api('POST', '/projects', s.ali.token, { name: 'Website Redesign', description: 'Q1' });
  assert.equal(r.status, 201);
  assert.equal(r.project.members[0].role, 'owner');
  s.pid = r.project._id;

  assert.equal((await api('GET', `/projects/${s.pid}`, s.omar.token)).status, 403, 'outsider blocked');
  assert.equal((await api('POST', `/projects/${s.pid}/members`, s.ali.token, { email: 'nobody@gmail.com' })).status, 404);
  assert.equal((await api('POST', `/projects/${s.pid}/members`, s.ali.token, { email: 'sara.member@gmail.com' })).status, 201);
  assert.equal((await api('POST', `/projects/${s.pid}/members`, s.ali.token, { email: 'sara.member@gmail.com' })).status, 409);
  assert.equal((await api('PATCH', `/projects/${s.pid}`, s.sara.token, { name: 'Hacked' })).status, 403);
  assert.equal((await api('DELETE', `/projects/${s.pid}`, s.sara.token)).status, 403);
  assert.equal((await api('GET', '/projects/not-an-id', s.ali.token)).status, 400);
});

test('socket: auth by token, room membership, live events', async () => {
  const noAuth = connect(`http://127.0.0.1:${port}`, { transports: ['websocket'], reconnection: false });
  const err = await new Promise((res) => noAuth.on('connect_error', (e) => res(e.message)));
  assert.equal(err, 'Not authenticated');
  noAuth.close();

  const { token } = await api('GET', '/auth/socket-token', s.sara.token);
  s.events = [];
  s.sock = connect(`http://127.0.0.1:${port}`, { transports: ['websocket'], auth: { token } });
  await new Promise((res, rej) => { s.sock.on('connect', res); s.sock.on('connect_error', rej); });
  for (const name of ['task:created', 'task:moved', 'comment:added', 'notification:new', 'project:removed']) {
    s.sock.on(name, (payload) => s.events.push([name, payload]));
  }
  const ack = await new Promise((res) => s.sock.emit('join-project', s.pid, res));
  assert.equal(ack.ok, true, 'a member can join the project room');

  const outsider = await api('GET', '/auth/socket-token', s.omar.token);
  const sock2 = connect(`http://127.0.0.1:${port}`, { transports: ['websocket'], auth: { token: outsider.token } });
  await new Promise((res) => sock2.on('connect', res));
  const ack2 = await new Promise((res) => sock2.emit('join-project', s.pid, res));
  assert.equal(ack2.ok, false, 'an outsider cannot join the project room');
  sock2.close();
});

test('tasks: create, assign, drag & drop ordering, live events', async () => {
  const mk = (title, extra = {}) => api('POST', `/projects/${s.pid}/tasks`, s.ali.token, { title, ...extra });
  const t1 = await mk('Design homepage', { priority: 'high', assignees: [s.sara.id] });
  const t2 = await mk('Write content');
  const t3 = await mk('Fix bugs');
  assert.deepEqual([t1.task.order, t2.task.order, t3.task.order], [0, 1, 2]);
  s.t = [t1.task._id, t2.task._id, t3.task._id];
  assert.equal((await mk('x', { assignees: [s.omar.id] })).status, 400, 'assignee must be a member');
  assert.equal((await mk('x', { status: 'nope' })).status, 400);

  const column = async (status) =>
    (await api('GET', `/projects/${s.pid}/tasks`, s.ali.token)).tasks
      .filter((t) => t.status === status).sort((a, b) => a.order - b.order).map((t) => `${t.title}:${t.order}`);

  await api('PATCH', `/tasks/${s.t[0]}/move`, s.ali.token, { status: 'in-progress', position: 0 });
  assert.deepEqual(await column('todo'), ['Write content:0', 'Fix bugs:1'], 'source column renumbered');
  await api('PATCH', `/tasks/${s.t[2]}/move`, s.ali.token, { status: 'todo', position: 0 });
  assert.deepEqual(await column('todo'), ['Fix bugs:0', 'Write content:1'], 'reorder in same column');
  await api('PATCH', `/tasks/${s.t[1]}/move`, s.ali.token, { status: 'in-progress', position: 99 });
  assert.deepEqual(await column('in-progress'), ['Design homepage:0', 'Write content:1'], 'position is clamped');
  assert.equal((await api('PATCH', `/tasks/${s.t[1]}/move`, s.omar.token, { status: 'done', position: 0 })).status, 403);

  let r = await api('PATCH', `/tasks/${s.t[0]}`, s.ali.token, { priority: 'low', description: 'Hero', dueDate: '2026-12-31' });
  assert.equal(r.task.priority, 'low');
  r = await api('PATCH', `/tasks/${s.t[0]}`, s.ali.token, { dueDate: null });
  assert.equal(r.task.dueDate, null);
  assert.equal((await api('PATCH', `/tasks/${s.t[0]}`, s.ali.token, { priority: 'urgent' })).status, 400);

  await sleep(300);
  const names = s.events.map((e) => e[0]);
  assert.equal(names.filter((n) => n === 'task:created').length, 3, 'Sara got 3 live task:created');
  assert.ok(names.includes('task:moved'), 'Sara got live task:moved');
  assert.ok(names.includes('notification:new'), 'Sara got a live notification');
});

test('comments and notifications', async () => {
  let r = await api('POST', `/tasks/${s.t[0]}/comments`, s.ali.token, { text: 'Looks good' });
  assert.equal(r.status, 201);
  const aliComment = r.comment._id;
  r = await api('POST', `/tasks/${s.t[0]}/comments`, s.sara.token, { text: 'On it' });
  const saraComment = r.comment._id;
  assert.equal((await api('POST', `/tasks/${s.t[0]}/comments`, s.ali.token, { text: '  ' })).status, 400);
  assert.equal((await api('POST', `/tasks/${s.t[0]}/comments`, s.omar.token, { text: 'hi' })).status, 403);
  assert.equal((await api('DELETE', `/comments/${aliComment}`, s.sara.token)).status, 403, 'member cannot delete others');
  assert.equal((await api('DELETE', `/comments/${saraComment}`, s.sara.token)).status, 200, 'author can delete own');
  assert.equal((await api('DELETE', `/comments/${aliComment}`, s.ali.token)).status, 200, 'owner can delete any');
  await sleep(200);
  assert.ok(s.events.some((e) => e[0] === 'comment:added'), 'live comment:added');

  r = await api('GET', '/notifications', s.sara.token);
  const types = r.notifications.map((n) => n.type);
  for (const t of ['added_to_project', 'task_assigned', 'task_moved', 'comment_added']) assert.ok(types.includes(t), t);
  assert.equal(r.unreadCount, r.notifications.length);
  assert.equal((await api('PATCH', `/notifications/${r.notifications[0]._id}/read`, s.ali.token)).status, 404, "not someone else's");
  await api('PATCH', '/notifications/read-all', s.sara.token);
  assert.equal((await api('GET', '/notifications', s.sara.token)).unreadCount, 0);
});

test('permissions, removing a member, cascade delete', async () => {
  assert.equal((await api('DELETE', `/tasks/${s.t[2]}`, s.sara.token)).status, 403, 'member cannot delete others tasks');
  const own = await api('POST', `/projects/${s.pid}/tasks`, s.sara.token, { title: 'Sara task' });
  assert.equal((await api('DELETE', `/tasks/${own.task._id}`, s.sara.token)).status, 200);

  s.events.length = 0;
  assert.equal((await api('DELETE', `/projects/${s.pid}/members/${s.sara.id}`, s.ali.token)).status, 200);
  await sleep(300);
  assert.ok(s.events.some((e) => e[0] === 'project:removed'), 'removed member is told live');
  s.events.length = 0;
  await api('POST', `/projects/${s.pid}/tasks`, s.ali.token, { title: 'After removal' });
  await sleep(300);
  assert.equal(s.events.filter((e) => e[0] === 'task:created').length, 0, 'removed member gets no more board events');
  assert.equal((await api('GET', `/projects/${s.pid}/tasks`, s.sara.token)).status, 403);
  assert.equal((await api('DELETE', `/projects/${s.pid}/members/${s.ali.id}`, s.ali.token)).status, 400, 'owner cannot be removed');
  assert.equal(await Task.countDocuments({ project: s.pid, assignees: s.sara.id }), 0);

  const stats = await api('GET', '/projects', s.ali.token);
  assert.equal(stats.projects[0].taskStats.total, 4);
  await User.updateOne({ _id: s.omar.id }, { role: 'admin' });
  assert.equal((await api('GET', '/projects', s.omar.token)).count, 1, 'global admin sees all projects');

  assert.equal((await api('DELETE', `/projects/${s.pid}`, s.ali.token)).status, 200);
  assert.equal(await Task.countDocuments({ project: s.pid }), 0);
  assert.equal(await Comment.countDocuments(), 0);
});

test('deleting a project notifies the other members', async () => {
  const bob = await register('Bob', 'bob.member@gmail.com');
  const p = await api('POST', '/projects', s.ali.token, { name: 'Temp project' });
  await api('POST', `/projects/${p.project._id}/members`, s.ali.token, { email: 'bob.member@gmail.com' });
  await api('DELETE', `/projects/${p.project._id}`, s.ali.token);
  const n = await api('GET', '/notifications', bob.token);
  assert.ok(n.notifications.some((x) => x.type === 'project_deleted'));
});

test('login rate limit counts only FAILED attempts', async () => {
  for (let i = 0; i < 25; i++) {
    const r = await api('POST', '/auth/login', null, { email: 'ali.owner@gmail.com', password: PW });
    assert.equal(r.status, 200);
  }
});