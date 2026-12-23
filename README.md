# FlowBoard — Project Management Tool

A premium full-stack kanban project management tool built for the **CodeAlpha Full Stack Development Internship**.

## Overview

FlowBoard helps a small team organise work: create projects, add team members, create tasks on a 3-column kanban board (To Do / In Progress / Done), assign tasks to users, move tasks between columns, and discuss work in task comments.

## Live Demo

**https://mohanrathodmr.github.io/CodeAlpha_ProjectManagementTool/**

GitHub Pages cannot run the Express backend, so the live link runs in **Live Demo mode**: the same UI works fully in your browser (demo login, projects, kanban board, create/move/comment/delete tasks, team members) with data saved only in your browser's `localStorage`. A gold **LIVE DEMO** badge is shown in the header. For the real full-stack version with the Express API, access control and hashed passwords, run it locally with `npm start` (below) — the app detects the backend automatically and uses the real API, no demo mode.

## Demo Login

A demo account and demo project with tasks are seeded automatically on first run:

- **Email:** `demo@example.com`
- **Password:** `demo1234`

(The demo password is stored hashed with scrypt + salt, exactly like every other user.)

## Features

- Register / login with securely hashed passwords (Node `crypto` scrypt + per-user salt, never plaintext)
- Session token (crypto-random) sent as a Bearer token, stored in `localStorage`
- Dashboard stats (projects, total/done tasks, overall progress) and project cards with progress bar + member avatars
- Create projects, add team members at creation or later from the board (Team Members modal), delete your own project
- Kanban board with 3 columns: To Do, In Progress, Done — drag & drop on desktop, ← / → buttons on every device
- Tasks with priority (High/Medium/Low), due date with overdue highlight, assignee and comment count
- Board search + priority filter, board progress bar
- Task detail modal: edit title/description, status, priority, due date, assignee, add and read comments
- Delete tasks (only the task creator or project owner) with a custom confirm dialog
- Access control: users only see projects they own or are a member of
- Responsive premium dark + gold UI in a single HTML file (toast feedback, Escape/backdrop modal close, XSS-escaped rendering)

## Tech Stack

- **Backend:** Node.js + Express.js
- **Database:** JSON file (`data/db.json`), created and seeded automatically on first run
- **Frontend:** HTML, CSS, vanilla JavaScript (served by the same Express server from `public/index.html`)
- **Auth:** scrypt password hashing + Bearer session tokens

## How to Run

```bash
npm install
npm start
```

Then open **http://localhost:3002** in your browser and login with the demo account above, or register a new account.

## API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | No | Register (`name`, `email`, `password`) |
| POST | `/api/auth/login` | No | Login (`email`, `password`) |
| GET | `/api/auth/me` | Yes | Current logged-in user |
| GET | `/api/users` | Yes | All users (id, name, email only) for assigning tasks |
| POST | `/api/projects` | Yes | Create project (`name`, `description`, `memberIds`) |
| GET | `/api/projects` | Yes | Projects the user owns or is a member of |
| GET | `/api/projects/:id` | Yes | One project with its tasks |
| POST | `/api/auth/logout` | Yes | Logout (session token invalidated on server) |
| POST | `/api/projects/:id/members` | Yes | Add a registered user as project member (`userId`) |
| DELETE | `/api/projects/:id` | Yes | Delete project with its tasks/comments (owner only) |
| POST | `/api/projects/:id/tasks` | Yes | Create task (`title`, `description`, `status`, `priority`, `dueDate`, `assigneeId`) |
| PATCH | `/api/tasks/:id` | Yes | Update task status / assignee / title / description / priority / dueDate |
| DELETE | `/api/tasks/:id` | Yes | Delete task (creator or project owner only) |
| POST | `/api/tasks/:id/comments` | Yes | Add a comment to a task |
| GET | `/api/tasks/:id/comments` | Yes | List comments of a task |

Auth header format: `Authorization: Bearer <token>`

## Project Structure

```
CodeAlpha_ProjectManagementTool/
├── index.html         # Copy of public/index.html for the GitHub Pages live demo (keep both in sync)
├── server.js          # Express API + static file server
├── package.json
├── public/
│   └── index.html     # Complete frontend (inline CSS/JS, incl. Live Demo fallback)
└── data/
    └── db.json        # Auto-created + seeded on first run (gitignored)
```

## Author

**Mohan Rathod**
CodeAlpha Full Stack Development Internship
Student ID: CA/DF1/462526
