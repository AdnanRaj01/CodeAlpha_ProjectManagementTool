<div align="center">

# TaskFlow: Project Management Tool

**A Trello-style Kanban app with real-time collaboration.**
Built with the MERN stack and Socket.io for the CodeAlpha Full Stack Development Internship.

[![CI](https://github.com/AdnanRaj01/CodeAlpha_ProjectManagementTool/actions/workflows/ci.yml/badge.svg)](https://github.com/AdnanRaj01/CodeAlpha_ProjectManagementTool/actions)
![Node](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/react-19-61DAFB?logo=react&logoColor=black)
![MongoDB](https://img.shields.io/badge/mongodb-mongoose-47A248?logo=mongodb&logoColor=white)
![Socket.io](https://img.shields.io/badge/socket.io-realtime-010101?logo=socket.io&logoColor=white)

<!-- When your video is ready, remove these comment markers and put your link:
[**Watch the video walkthrough**](VIDEO_LINK)
-->

![TaskFlow board](docs/screenshots/04-board.png)

</div>

<!-- DEMO VIDEO (enable later)
## Demo video

Option 1: on github.com click the pencil icon on this README and drag your .mp4 file into the editor.
Option 2: upload the video to LinkedIn or YouTube and link a screenshot:

[![Watch the demo](docs/screenshots/04-board.png)](VIDEO_LINK)
-->

## Features

- **Authentication:** register/login with JWT in an httpOnly cookie, bcrypt password hashing, strong password policy (client and server), show/hide password, rate limiting
- **Projects:** create, edit, delete, color labels, progress bars, search
- **Team roles:** owner, admin and member permissions inside every project, plus a system admin
- **Kanban board:** drag and drop across To Do, In Progress, Review and Done with persistent order (optimistic UI with rollback)
- **Tasks:** priority, due dates with overdue highlight, descriptions, multiple assignees, comments
- **Real-time:** live task moves, edits, comments and member changes with Socket.io; automatic resync after reconnect
- **Notifications:** bell with unread badge, live toasts, mark as read, deep links to the task
- **UX and accessibility:** loading skeletons, toasts, dark mode, responsive layout (desktop, tablet, mobile), keyboard drag and drop, keyboard-accessible modals, WCAG AA text contrast
- **SEO and performance:** landing page, meta tags, per-page titles, `noindex` for private pages, code splitting
- **Quality:** ESLint, API integration tests against a real MongoDB, unit tests, GitHub Actions CI

## Screenshots

| Landing | Register | Dashboard |
|---|---|---|
| ![Landing page](docs/screenshots/01-landing.png) | ![Register page](docs/screenshots/02-register.png) | ![Dashboard](docs/screenshots/03-dashboard.png) |
| **Task details** | **Notifications** | **Members** |
| ![Task details](docs/screenshots/05-task-modal.png) | ![Notifications](docs/screenshots/06-notifications.png) | ![Members](docs/screenshots/07-members.png) |
| **Dark mode** | **Mobile** | **Live sync** |
| ![Dark mode](docs/screenshots/08-dark-mode.png) | ![Mobile view](docs/screenshots/09-mobile.png) | ![Live sync](docs/screenshots/live-sync.gif) |

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Tailwind CSS 4, @hello-pangea/dnd, Axios, Socket.io client |
| Backend | Node.js, Express, Mongoose, Zod, JWT, bcrypt, Socket.io, Helmet, express-rate-limit |
| Database | MongoDB |
| Testing and CI | node:test, Vitest, ESLint, GitHub Actions |

## Architecture

```mermaid
flowchart LR
  B[Browser: React + Vite] -->|REST /api, httpOnly cookie| A[Express API]
  B -->|WebSocket + short-lived token| A
  A --> M[(MongoDB)]
```

- REST calls use a session stored in an httpOnly cookie.
- Socket.io authenticates with a one-hour socket token (`GET /api/auth/socket-token`). That token cannot be used for REST calls.
- Every project action checks the user's role (owner, admin, member) on the server.
- API responses are sent with `Cache-Control: no-store`.

## Project structure

```
CodeAlpha_ProjectManagementTool/
├── .github/workflows/ci.yml
├── docs/screenshots/
├── server/
│   ├── src/ (config, models, controllers, routes, middleware, validators, sockets, utils)
│   ├── scripts/ (resetData.js, seedDemo.js)
│   └── tests/api.test.js
└── client/
    └── src/ (api, context, hooks, lib, components, pages, utils)
```

## Getting started

**Requirements:** Node.js 20 or newer and a MongoDB server running locally (or any MongoDB connection string).

```bash
git clone https://github.com/AdnanRaj01/CodeAlpha_ProjectManagementTool.git
cd CodeAlpha_ProjectManagementTool

# 1) Backend
cd server
npm install
cp .env.example .env        # then set a long random JWT_SECRET
npm run db:seed             # optional: demo users, projects and tasks
npm run dev                 # API on http://localhost:5000

# 2) Frontend (open a second terminal)
cd client
npm install
cp .env.example .env
npm run dev                 # app on http://localhost:5173
```

On Windows PowerShell use `copy .env.example .env` instead of `cp`.

Demo accounts after `npm run db:seed` (password `Demo@12345`):

| Role | Email |
|---|---|
| Owner | `ali.demo@gmail.com` |
| Member | `sara.demo@gmail.com` |
| Admin | `omar.demo@gmail.com` |

Tip: log in as two different users in two browsers (one normal, one private window) to see the live updates.

### Environment variables

| Where | Variable | Description |
|---|---|---|
| server | `MONGO_URI` | MongoDB connection string |
| server | `JWT_SECRET` | Long random secret |
| server | `CLIENT_URL` | Allowed frontend origin(s), comma separated, no trailing slash |
| server | `TRUST_PROXY` | Number of reverse proxies in front of the API (default `1`) |
| server | `JWT_EXPIRES_IN`, `PORT`, `NODE_ENV` | Optional |
| client | `VITE_API_URL` | API base URL, e.g. `http://localhost:5000/api` |
| client | `VITE_SOCKET_URL` | Backend origin for Socket.io, e.g. `http://localhost:5000` |

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `npm start` (server) | Start the API |
| `npm test` (server) | API integration tests (needs MongoDB; uses a separate `*_test` database) |
| `npm run db:seed` / `npm run db:reset -- --yes` (server) | Demo data / wipe local data |
| `npm run dev`, `npm run lint`, `npm test`, `npm run build` (client) | Development server, quality checks, production build |

## Testing

- **Server:** end-to-end tests against a real Express app, MongoDB and Socket.io: auth, validation, permissions, drag and drop ordering, comments, notifications and live events.
- **Client:** unit tests for the validation rules and ESLint.
- **CI:** GitHub Actions runs all of the above on every push.

## API overview

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `login`, `logout`, `GET /api/auth/me`, `/api/auth/socket-token` |
| Projects | `GET/POST /api/projects`, `GET/PATCH/DELETE /api/projects/:id`, `POST /:id/members`, `DELETE /:id/members/:userId` |
| Tasks | `GET/POST /api/projects/:id/tasks`, `PATCH/DELETE /api/tasks/:id`, `PATCH /:id/move`, `PATCH /:id/assign` |
| Comments | `GET/POST /api/tasks/:id/comments`, `DELETE /api/comments/:id` |
| Notifications | `GET /api/notifications`, `PATCH /:id/read`, `PATCH /read-all` |

**Real-time events (server to client):** `task:created`, `task:updated`, `task:moved`, `task:deleted`, `comment:added`, `comment:deleted`, `project:updated`, `project:deleted`, `project:removed`, `notification:new`.

## Security

Passwords hashed with bcrypt, httpOnly cookies, Helmet headers, CORS allow-list, rate limiting (failed logins only), Zod validation on every input, role checks on every project action, strict server-side password policy, socket tokens that cannot call the REST API, and no-store API caching.

## Roadmap

Public cloud deployment, email verification and password reset, profile page with avatar upload, task labels and subtasks, activity log, due-date reminders, file attachments, project archive, TanStack Query.

## Author

**Muhammad Adnan** · [LinkedIn](https://www.linkedin.com/in/muhammad-adnan-a0a1aa2b1/) · [GitHub](https://github.com/AdnanRaj01)

Built during the [CodeAlpha](https://www.codealpha.tech) Full Stack Development internship.