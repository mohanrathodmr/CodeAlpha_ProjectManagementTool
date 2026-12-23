const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3002;
const DB_PATH = path.join(__dirname, 'data', 'db.json');
const STATUSES = ['To Do', 'In Progress', 'Done'];

app.use(express.json());
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});
const PRIORITIES = ['High', 'Medium', 'Low'];
function cleanPriority(v) { return PRIORITIES.includes(v) ? v : 'Medium'; }
function cleanDueDate(v) { return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null; }
app.use(express.static(path.join(__dirname, 'public')));

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}
function verifyPassword(password, salt, expectedHash) {
  const hash = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(hash, Buffer.from(expectedHash, 'hex'));
}

function seedDB() {
  const demo = hashPassword('demo1234');
  const now = new Date().toISOString();
  return {
    users: [{ id: 1, name: 'Demo User', email: 'demo@example.com', salt: demo.salt, passwordHash: demo.hash, createdAt: now }],
    projects: [{ id: 1, name: 'Website Redesign Launch', description: 'Demo project: redesign the company website, fix mobile layout and launch the new landing page.', ownerId: 1, members: [1], createdAt: now }],
    tasks: [
      { id: 1, projectId: 1, title: 'Design homepage hero section', description: 'Create a premium dark hero with headline, CTA button and product visual.', status: 'In Progress', priority: 'High', dueDate: null, assigneeId: 1, creatorId: 1, createdAt: now },
      { id: 2, projectId: 1, title: 'Fix mobile navigation menu', description: 'Hamburger menu overlaps the logo on small screens. Fix spacing and test on 360px width.', status: 'To Do', priority: 'High', dueDate: null, assigneeId: 1, creatorId: 1, createdAt: now },
      { id: 3, projectId: 1, title: 'Write launch announcement post', description: 'Short announcement for social media with launch date and feature highlights.', status: 'To Do', priority: 'Medium', dueDate: null, assigneeId: null, creatorId: 1, createdAt: now },
      { id: 4, projectId: 1, title: 'Collect user feedback survey', description: 'Survey sent to 50 beta users. Summarise top 5 requested features.', status: 'Done', priority: 'Low', dueDate: null, assigneeId: 1, creatorId: 1, createdAt: now }
    ],
    comments: [{ id: 1, taskId: 1, userId: 1, text: 'First draft is ready. Gold accent version looks much more premium than the blue one.', createdAt: now }],
    sessions: {},
    nextUserId: 2, nextProjectId: 2, nextTaskId: 5, nextCommentId: 2
  };
}
function loadDB() {
  if (!fs.existsSync(DB_PATH)) { const db = seedDB(); saveDB(db); return db; }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}
function saveDB(db) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}
let db = loadDB();

function publicUser(u) { return { id: u.id, name: u.name, email: u.email }; }
function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token || !db.sessions[token]) return res.status(401).json({ error: 'Please login first.' });
  const user = db.users.find(u => u.id === db.sessions[token]);
  if (!user) return res.status(401).json({ error: 'Session expired. Please login again.' });
  req.user = user;
  next();
}
function makeSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = userId;
  saveDB(db);
  return token;
}
function canAccessProject(user, project) {
  return project && (project.ownerId === user.id || (project.members || []).includes(user.id));
}
function projectView(p) {
  const tasks = db.tasks.filter(t => t.projectId === p.id);
  return { ...p, ownerName: (db.users.find(u => u.id === p.ownerId) || {}).name || 'Unknown', taskCount: tasks.length, doneCount: tasks.filter(t => t.status === 'Done').length };
}
function taskView(t) {
  const assignee = db.users.find(u => u.id === t.assigneeId);
  return { ...t, assigneeName: assignee ? assignee.name : 'Unassigned', commentCount: db.comments.filter(c => c.taskId === t.id).length };
}

// Auth
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !name.trim() || !email || !password) return res.status(400).json({ error: 'Name, email and password are required.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return res.status(400).json({ error: 'Please enter a valid email address.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  if (db.users.some(u => u.email.toLowerCase() === email.toLowerCase())) return res.status(409).json({ error: 'Email already registered. Please login.' });
  const { salt, hash } = hashPassword(password);
  const user = { id: db.nextUserId++, name: name.trim(), email: email.trim(), salt, passwordHash: hash, createdAt: new Date().toISOString() };
  db.users.push(user);
  saveDB(db);
  res.status(201).json({ token: makeSession(user.id), user: publicUser(user) });
});
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = db.users.find(u => u.email.toLowerCase() === (email || '').toLowerCase());
  if (!user || !verifyPassword(password || '', user.salt, user.passwordHash)) return res.status(401).json({ error: 'Invalid email or password.' });
  res.json({ token: makeSession(user.id), user: publicUser(user) });
});
app.get('/api/auth/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));
app.post('/api/auth/logout', auth, (req, res) => {
  const token = (req.headers.authorization || '').slice(7);
  delete db.sessions[token];
  saveDB(db);
  res.json({ message: 'Logged out.' });
});
app.get('/api/users', auth, (req, res) => res.json({ users: db.users.map(publicUser) }));

// Projects
app.post('/api/projects', auth, (req, res) => {
  const { name, description, memberIds } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: 'Project name is required.' });
  const members = new Set([req.user.id]);
  if (Array.isArray(memberIds)) memberIds.forEach(id => { if (db.users.some(u => u.id === Number(id))) members.add(Number(id)); });
  const project = { id: db.nextProjectId++, name: name.trim(), description: description || '', ownerId: req.user.id, members: [...members], createdAt: new Date().toISOString() };
  db.projects.push(project);
  saveDB(db);
  res.status(201).json({ project: projectView(project) });
});
app.get('/api/projects', auth, (req, res) => {
  res.json({ projects: db.projects.filter(p => canAccessProject(req.user, p)).map(projectView) });
});
app.get('/api/projects/:id', auth, (req, res) => {
  const project = db.projects.find(p => p.id === Number(req.params.id));
  if (!canAccessProject(req.user, project)) return res.status(404).json({ error: 'Project not found or you do not have access.' });
  res.json({ project: projectView(project), tasks: db.tasks.filter(t => t.projectId === project.id).map(taskView) });
});

app.post('/api/projects/:id/members', auth, (req, res) => {
  const project = db.projects.find(p => p.id === Number(req.params.id));
  if (!canAccessProject(req.user, project)) return res.status(404).json({ error: 'Project not found or you do not have access.' });
  const member = db.users.find(u => u.id === Number((req.body || {}).userId));
  if (!member) return res.status(404).json({ error: 'User not found. Ask your teammate to register first.' });
  if (project.members.includes(member.id)) return res.status(409).json({ error: member.name + ' is already a member of this project.' });
  project.members.push(member.id);
  saveDB(db);
  res.status(201).json({ project: projectView(project) });
});
app.delete('/api/projects/:id', auth, (req, res) => {
  const project = db.projects.find(p => p.id === Number(req.params.id));
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  if (project.ownerId !== req.user.id) return res.status(403).json({ error: 'Only the project owner can delete this project.' });
  const taskIds = db.tasks.filter(t => t.projectId === project.id).map(t => t.id);
  db.comments = db.comments.filter(c => !taskIds.includes(c.taskId));
  db.tasks = db.tasks.filter(t => t.projectId !== project.id);
  db.projects = db.projects.filter(p => p.id !== project.id);
  saveDB(db);
  res.json({ message: 'Project deleted.' });
});

// Tasks
app.post('/api/projects/:id/tasks', auth, (req, res) => {
  const project = db.projects.find(p => p.id === Number(req.params.id));
  if (!canAccessProject(req.user, project)) return res.status(404).json({ error: 'Project not found or you do not have access.' });
  const { title, description, status, assigneeId, priority, dueDate } = req.body || {};
  if (!title || !title.trim()) return res.status(400).json({ error: 'Task title is required.' });
  const task = {
    id: db.nextTaskId++, projectId: project.id, title: title.trim(), description: description || '',
    status: STATUSES.includes(status) ? status : 'To Do', priority: cleanPriority(priority), dueDate: cleanDueDate(dueDate),
    assigneeId: assigneeId && db.users.some(u => u.id === Number(assigneeId)) ? Number(assigneeId) : null,
    creatorId: req.user.id, createdAt: new Date().toISOString()
  };
  db.tasks.push(task);
  if (task.assigneeId && !project.members.includes(task.assigneeId)) project.members.push(task.assigneeId);
  saveDB(db);
  res.status(201).json({ task: taskView(task) });
});
app.patch('/api/tasks/:id', auth, (req, res) => {
  const task = db.tasks.find(t => t.id === Number(req.params.id));
  if (!task) return res.status(404).json({ error: 'Task not found.' });
  const project = db.projects.find(p => p.id === task.projectId);
  if (!canAccessProject(req.user, project)) return res.status(403).json({ error: 'You do not have access to this task.' });
  const { status, assigneeId, title, description, priority, dueDate } = req.body || {};
  if (status !== undefined) {
    if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Status must be To Do, In Progress or Done.' });
    task.status = status;
  }
  if (assigneeId !== undefined) {
    task.assigneeId = assigneeId && db.users.some(u => u.id === Number(assigneeId)) ? Number(assigneeId) : null;
    if (task.assigneeId && !project.members.includes(task.assigneeId)) project.members.push(task.assigneeId);
  }
  if (priority !== undefined) task.priority = cleanPriority(priority);
  if (dueDate !== undefined) task.dueDate = cleanDueDate(dueDate);
  if (title !== undefined) {
    if (!title.trim()) return res.status(400).json({ error: 'Task title cannot be empty.' });
    task.title = title.trim();
  }
  if (description !== undefined) task.description = description;
  saveDB(db);
  res.json({ task: taskView(task) });
});
app.delete('/api/tasks/:id', auth, (req, res) => {
  const task = db.tasks.find(t => t.id === Number(req.params.id));
  if (!task) return res.status(404).json({ error: 'Task not found.' });
  const project = db.projects.find(p => p.id === task.projectId);
  if (!(task.creatorId === req.user.id || (project && project.ownerId === req.user.id))) {
    return res.status(403).json({ error: 'Only the task creator or project owner can delete this task.' });
  }
  db.tasks = db.tasks.filter(t => t.id !== task.id);
  db.comments = db.comments.filter(c => c.taskId !== task.id);
  saveDB(db);
  res.json({ message: 'Task deleted.' });
});

// Comments
app.post('/api/tasks/:id/comments', auth, (req, res) => {
  const task = db.tasks.find(t => t.id === Number(req.params.id));
  if (!task) return res.status(404).json({ error: 'Task not found.' });
  const project = db.projects.find(p => p.id === task.projectId);
  if (!canAccessProject(req.user, project)) return res.status(403).json({ error: 'You do not have access to this task.' });
  const text = (req.body && req.body.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Comment cannot be empty.' });
  const comment = { id: db.nextCommentId++, taskId: task.id, userId: req.user.id, text, createdAt: new Date().toISOString() };
  db.comments.push(comment);
  saveDB(db);
  res.status(201).json({ comment: { ...comment, userName: req.user.name } });
});
app.get('/api/tasks/:id/comments', auth, (req, res) => {
  const task = db.tasks.find(t => t.id === Number(req.params.id));
  if (!task) return res.status(404).json({ error: 'Task not found.' });
  const project = db.projects.find(p => p.id === task.projectId);
  if (!canAccessProject(req.user, project)) return res.status(403).json({ error: 'You do not have access to this task.' });
  const comments = db.comments.filter(c => c.taskId === task.id).map(c => ({ ...c, userName: (db.users.find(u => u.id === c.userId) || {}).name || 'Unknown' }));
  res.json({ comments });
});

app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'API route not found.' });
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => console.log(`FlowBoard project tool running at http://localhost:${PORT}`));
