# Muralis

> Soft, simple, real-time boards for everyone.

A collaborative visual curation app built with Next.js, Supabase, and Tailwind CSS.

## Setup Checklist

### 1. Create a Supabase Project
- Go to [supabase.com](https://supabase.com) and create a new project.
- In the **SQL Editor**, paste and run the contents of [`setup.sql`](./setup.sql).
- In **Storage**, confirm the `board-images` bucket was created and is set to **Public**.

### 2. Configure Environment Variables
```bash
cp .env.local.example .env.local
```
Fill in your credentials from **Supabase > Project Settings > API**:
- `NEXT_PUBLIC_SUPABASE_URL` — your project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — your `anon` / public key
- `GEMINI_API_KEY` - your Gemini key

### 3. Install & Run Locally
```bash
npm install
npm run dev
```
Open http://localhost:3000

### 4. Deploy to Vercel
1. Push this repo to GitHub.
2. Import the repo in Vercel (vercel.com).
3. Add your environment variables in Vercel > Project > Settings > Environment Variables.
4. Deploy — Vercel handles the Next.js build automatically.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Styling | Tailwind CSS + Custom CSS |
| Database | Supabase (PostgreSQL) |
| Real-time | Supabase Realtime |
| Storage | Supabase Storage |
| Animations | Framer Motion |
| Drag and Drop | @dnd-kit/sortable |
| Icons | Lucide React |
| Fonts | Instrument Serif + Inter |

## Features

- Pastel card colors: 6 curated swatches, editable any time
- Text and image cards: clean editorial layout
- 3 view modes: Stream, Moodboard, Columns
- Real-time sync: all changes broadcast instantly
- Drag-and-drop reordering: smooth @dnd-kit sortable
- Comments and reactions: per-card comment drawers + heart counters
- Shareable boards: one-click link copy with toast
- Board permissions: Open or View-Only toggle
