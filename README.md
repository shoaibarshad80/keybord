# TypeMaster

![Language](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![Platform](https://img.shields.io/badge/platform-Web-24292F?logo=project&logoColor=white) [![Live Demo](https://img.shields.io/badge/Live_Demo-visit-2EA44F?logo=vercel&logoColor=white)](https://keybord-teal.vercel.app) ![Stars](https://img.shields.io/github/stars/shoaibarshad80/keybord?style=social) ![Last%20Commit](https://img.shields.io/github/last-commit/shoaibarshad80/keybord/main?label=last%20commit)

A professional typing platform built with Next.js 16, React 19, Tailwind CSS 4, and shadcn/ui.

All progress is stored locally in your browser (LocalStorage) — no accounts, no server.

## Features

- 10 progressive levels, 6 practice modes, 6 challenge categories
- Hash-based routing: Dashboard / Levels / Practice / Progress / Challenges / Settings
- Sound engine with 4 switchable styles (Mechanical / Typewriter / Soft / Digital)
  - Spacebar "thock", error cues, celebration fanfares
  - Toggle sound anywhere via the speaker button (typing toolbar, navbar, result page)
- Printable and downloadable (PNG) Certificate of Achievement on every result page
- Responsive layout with light/dark themes

## Requirements

- Node.js 18+ (developed against Node 22)

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Production

```bash
npm run build
npm start
```

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the development server on port 3000 |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run db:generate` | Generate the Prisma client |
| `npm run db:push` | Push the Prisma schema to the database |
| `npm run db:migrate` | Create and apply a migration |
| `npm run db:reset` | Reset the database |

## Database (optional)

The typing experience runs entirely client-side, so no database is required to use the app.
A Prisma + SQLite schema is included for future server-side features. To use it:

```bash
cp .env.example .env   # Windows: copy .env.example .env
npm run db:push
```

## Tech stack

- Next.js 16 (App Router + Pages Router, `output: "standalone"`)
- React 19, TypeScript
- Tailwind CSS 4, shadcn/ui, Radix UI
- Zustand (state), TanStack Query/Table, Framer Motion
- Prisma ORM with SQLite

---

⭐ **Found this project useful? Give it a star — it really helps!**

Connect: [GitHub](https://github.com/shoaibarshad80) · [Portfolio](https://shoaibarshad-seven.vercel.app) · [LinkedIn](https://linkedin.com/in/shoaib-arshad-24200339b)
