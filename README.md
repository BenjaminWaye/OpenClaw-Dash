# OpenClaw Dash

OpenClaw Dash is a Next.js + Convex dashboard app with:

- Mission Control activity feed with task CRUD
- Task communication history (append messages per task)
- Weekly calendar view for future scheduled tasks
- Global search across tasks + memories/documents
- Workspace/log indexing into Convex for global search
- OpenClaw activity log feed in Mission Control
- Memories/Documents seed and management page
- Installed skills page (placeholder list, editable in UI)

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Convex (auth-less setup)

## Setup

1. Install dependencies:

```bash
npm install
```

2. Initialize/start Convex dev backend:

```bash
npx convex dev
```

3. Copy `.env.local.example` to `.env.local` and make sure `NEXT_PUBLIC_CONVEX_URL` is set (Convex CLI usually writes this).

4. Start the app:

```bash
npm run dev
```

5. Open `http://localhost:3000`.

## Routes

- `/` Mission Control dashboard
- `/calendar` Weekly schedule view
- `/search` Global search
- `/memories` Memory/Document seed + CRUD
- `/skills` Installed skills placeholder list (editable)

## Convex Notes

- Schema is defined in `convex/schema.ts`.
- Task functions are in `convex/tasks.ts`.
- Memory/document functions are in `convex/memories.ts`.
- Indexing/activity ingest functions are in `convex/indexing.ts`.
- Global search query is in `convex/search.ts`.

## Auto Ingest: Workspace + OpenClaw Logs

The local indexer pushes workspace files and OpenClaw logs into Convex using the Convex HTTP API.

Environment variables:

- `WORKSPACE_ROOT` (default: `/Users/benjaminwaye/.openclaw/workspace`)
- `OPENCLAW_LOG_ROOT` (default: `/Users/benjaminwaye/.openclaw/logs`)
- `CONVEX_URL` (falls back to `NEXT_PUBLIC_CONVEX_URL`)
- `CONVEX_ADMIN_KEY` (required for server-side HTTP mutations/queries)

Run workspace indexing:

```bash
npm run index:workspace
```

Run OpenClaw log indexing + activity ingest:

```bash
npm run index:logs
```

## Scripts

- `npm run dev` - start Next.js dev server
- `npm run build` - production build
- `npm run start` - run production server
- `npm run convex:dev` - start Convex dev
- `npm run index:workspace` - index all workspace text files into `indexed_documents`
- `npm run index:logs` - index OpenClaw logs + ingest activity logs
