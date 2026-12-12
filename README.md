<div align="center">

<img src="public/images/framework-logo.png" alt="FrameWork logo" width="180" />

# 🎬 FrameWork

### Build Films Together.

A film collaboration platform for film students and independent short filmmakers in India.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Backend-3FCF8E?logo=supabase&logoColor=white)

</div>

---

## 💡 Why FrameWork?

Many filmmakers have a script but no crew. Many editors, actors and cinematographers have skills but no project. FrameWork connects the two.

**Idea → Script → Crew → Collaboration → Film → Credits**

## ✨ Features

- **Project posting** with roles, tags, posters and scripts
- **Project discovery** for collaborators looking for work
- **Applications** that creators can accept or reject
- **Team chat** per project, updated in real time
- **Notifications** for account activity
- **Profiles** with skills, resume, avatar and a public page with credits
- **Authentication** with email and password

## 🛠️ Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, React Router 7, Motion |
| Styling | Tailwind CSS 4 |
| Backend | Supabase (Auth, PostgreSQL, Storage, Realtime) |
| Tooling | Vite 8, ESLint |
| Hosting config | Vercel |

## 🏗️ Architecture

```mermaid
flowchart LR
    U[Browser] --> R[React + Vite app]
    R --> A[Supabase Auth]
    R --> D[(PostgreSQL + RPC)]
    R --> S[Storage]
    R <--> T[Realtime]
```

## 🚀 Getting Started

**Requirements:** Node.js 20.19+ or 22.12+, and a Supabase project.

```bash
git clone https://github.com/Anant4500/Frame-Work.git
cd Frame-Work
npm install
```

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Then start the app:

```bash
npm run dev
```

> **Note:** `supabase/migrations` contains incremental changes, not the full base schema. A fresh Supabase project also needs the base tables, functions and storage buckets.

## 📜 Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the build |
| `npm run lint` | Run ESLint |

## 📁 Project Structure

```text
src/
├── components/   # UI, chat, project and registration components
├── context/      # Authentication state
├── data/         # Film roles and skills
├── hooks/        # Custom hooks
├── lib/          # Supabase client
├── pages/        # Route pages
└── utils/        # Helpers
supabase/
└── migrations/   # SQL changes
```

## 👤 Author

**Anant Patil** · [GitHub](https://github.com/Anant4500)
