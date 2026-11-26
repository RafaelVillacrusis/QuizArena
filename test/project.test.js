const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

test('database schema defines duplicate-answer protection', () => {
  const schema = fs.readFileSync(path.join(root, 'schema.sql'), 'utf8');
  assert.match(schema, /UNIQUE KEY uq_answer_once \(session_id, student_id, question_id\)/);
  assert.match(schema, /UNIQUE KEY uq_session_student \(session_id, student_id\)/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS session_scores/);
});

test('frontend exposes the core game screens', () => {
  const html = fs.readFileSync(path.join(root, 'public', 'index.html'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'public', 'app.js'), 'utf8');
  assert.match(html, /QuizArena/);
  assert.match(app, /answer:submit/);
  assert.match(app, /leaderboard:update/);
  assert.match(app, /game:finished/);
});

test('quiz management separates edit, publish, unpublish, and delete actions', () => {
  const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'public', 'app.js'), 'utf8');
  assert.match(server, /app\.put\('\/api\/quizzes\/:id'/);
  assert.match(server, /app\.post\('\/api\/quizzes\/:id\/publish'/);
  assert.match(server, /app\.post\('\/api\/quizzes\/:id\/unpublish'/);
  assert.match(server, /app\.delete\('\/api\/quizzes\/:id'/);
  assert.match(server, /Unpublish this quiz before deleting it/);
  assert.match(app, /data-unpublish/);
  assert.match(app, /confirm\('Delete this quiz\?/);
});

test('authentication routes use an in-memory rate limiter', () => {
  const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  assert.match(server, /app\.post\('\/api\/auth\/register', authRateLimit/);
  assert.match(server, /app\.post\('\/api\/auth\/login', authRateLimit/);
  assert.match(server, /status\(429\)/);
});

test('quiz edits preserve historical question rows and create a current version', () => {
  const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  const schema = fs.readFileSync(path.join(root, 'schema.sql'), 'utf8');
  const editRoute = server.slice(server.indexOf("app.put('/api/quizzes/:id'"), server.indexOf('async function saveQuestions'));
  assert.match(editRoute, /UPDATE questions SET is_current=FALSE/);
  assert.match(editRoute, /saveQuestions\(connection, quizId, questions\)/);
  assert.doesNotMatch(editRoute, /DELETE FROM questions/);
  assert.match(server, /is_current=TRUE ORDER BY position/);
  assert.match(schema, /is_current BOOLEAN NOT NULL DEFAULT TRUE/);
  assert.match(schema, /FOREIGN KEY \(question_id\) REFERENCES questions\(id\)/);
});

test('editing a quiz with history requires explicit confirmation in the frontend', () => {
  const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'public', 'app.js'), 'utf8');
  assert.match(server, /AS hasGameHistory/);
  assert.match(app, /You are editing a quiz with existing game history\. Your changes will apply to future game sessions\. Previous game records and results will remain unchanged\./);
  assert.match(app, /id="cancelHistoryEdit"/);
  assert.match(app, /id="confirmHistoryEdit"/);
  assert.match(app, /data-unpublish/);
});

test('teacher dashboard routes share one shell with all four sections', () => {
  const app = fs.readFileSync(path.join(root, 'public', 'app.js'), 'utf8');
  const dashboardStart = app.indexOf('async function teacherDashboard(');
  const dashboardEnd = app.indexOf('\nasync function quizListPage()', dashboardStart);
  const routeStart = app.indexOf('function route() {');
  const routeEnd = app.indexOf('\n}\n\ndocument.getElementById', routeStart);
  const dashboard = app.slice(dashboardStart, dashboardEnd);
  const route = app.slice(routeStart, routeEnd);

  assert.notEqual(dashboardStart, -1);
  assert.notEqual(dashboardEnd, -1);
  assert.equal((dashboard.match(/app\.innerHTML\s*=/g) || []).length, 1);
  assert.match(dashboard, /id="teacherSectionContent"/);
  assert.match(dashboard, /href="#\/teacher"[^>]*>[\s\S]*?Dashboard overview/);
  assert.match(dashboard, /href="#\/quizzes"[^>]*>[\s\S]*?My quizzes/);
  assert.match(dashboard, /href="#\/host"[^>]*>[\s\S]*?Host a game/);
  assert.match(dashboard, /href="#\/sessions"[^>]*>[\s\S]*?Game sessions/);
  assert.match(dashboard, /if \(section === 'quizzes'\) return quizListPage\(\)/);
  assert.match(dashboard, /if \(section === 'host'\) return hostPage\(\)/);
  assert.match(dashboard, /if \(section === 'sessions'\) return sessionsPage\(\)/);
  assert.notEqual(routeStart, -1);
  assert.match(route, /parts\[0\] === 'teacher'\) return teacherDashboard\('overview'\)/);
  assert.match(route, /parts\[0\] === 'quizzes'\) return teacherDashboard\('quizzes'\)/);
  assert.match(route, /parts\[0\] === 'host'\) return teacherDashboard\('host'\)/);
  assert.match(route, /parts\[0\] === 'sessions'\) return teacherDashboard\('sessions'\)/);
});

test('automatic and manual question progression use the guarded server advance path', () => {
  const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'public', 'app.js'), 'utf8');
  const advanceStart = server.indexOf('async function advanceQuestion(');
  const advanceEnd = server.indexOf('\nasync function sendQuestion(', advanceStart);
  const sendStart = advanceEnd;
  const sendEnd = server.indexOf("\napp.get('/api/health'", sendStart);
  const manualStart = server.indexOf("socket.on('game:next'");
  const manualEnd = server.indexOf("socket.on('answer:submit'", manualStart);
  const advance = server.slice(advanceStart, advanceEnd);
  const send = server.slice(sendStart, sendEnd);
  const manual = server.slice(manualStart, manualEnd);

  assert.notEqual(advanceStart, -1);
  assert.match(advance, /room\.status !== 'active' \|\| room\.currentQuestionId !== expectedQuestionId \|\| room\.advancing/);
  assert.match(send, /room\.timer = setTimeout\(async \(\) =>/);
  assert.match(send, /await advanceQuestion\(roomCode, question\.id\)/);
  assert.match(send, /\}, question\.timeLimit \* 1000\)/);
  assert.match(manual, /await advanceQuestion\(code, room\.currentQuestionId, socket\)/);
  assert.match(app, /nextButton\.onclick = \(\) => liveSocket\.emit\('game:next', \{ roomCode \}\)/);
});
