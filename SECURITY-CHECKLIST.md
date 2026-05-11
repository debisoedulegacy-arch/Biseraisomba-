# Debiso Best Makerlab — Content Publishing System
## Complete Setup Guide & Architecture Reference

---

## 1. ARCHITECTURE OVERVIEW

```
┌─────────────────────────────────────────────────────────────────────┐
│                     DEBISO PUBLISH SYSTEM                           │
│                                                                     │
│  ┌──────────┐   ┌──────────┐   ┌────────────┐   ┌──────────────┐  │
│  │  Canva   │   │  CapCut  │   │Google Drive│   │ Local Upload │  │
│  │ Publish  │   │ (Manual  │   │  (OAuth)   │   │  (Browser)   │  │
│  │Extension │   │ Export)  │   │            │   │              │  │
│  └────┬─────┘   └────┬─────┘   └─────┬──────┘   └──────┬───────┘  │
│       │              │               │                  │          │
│       └──────────────┴───────────────┴──────────────────┘          │
│                              │                                      │
│                    ┌─────────▼──────────┐                           │
│                    │   NEXT.JS FRONTEND │                           │
│                    │   (Dashboard UI)   │                           │
│                    │  - Content Queue   │                           │
│                    │  - Calendar View   │                           │
│                    │  - Analytics       │                           │
│                    │  - Settings        │                           │
│                    └─────────┬──────────┘                           │
│                              │                                      │
│                    ┌─────────▼──────────┐                           │
│                    │  NEXT.JS API ROUTES│                           │
│                    │  /api/posts        │                           │
│                    │  /api/upload       │                           │
│                    │  /api/canva        │                           │
│                    │  /api/auth         │                           │
│                    │  /api/analytics    │                           │
│                    └──┬──────────────┬──┘                           │
│                       │              │                              │
│           ┌───────────▼──┐   ┌───────▼────────┐                    │
│           │  PostgreSQL   │   │  BullMQ Queue  │                    │
│           │  (Prisma ORM) │   │  (Redis)       │                    │
│           └───────────────┘   └───────┬────────┘                    │
│                                       │                             │
│                             ┌─────────▼──────────┐                  │
│                             │  PUBLISH WORKER    │                  │
│                             │  (Node.js process) │                  │
│                             └──┬──┬──┬──┬────────┘                  │
│                                │  │  │  │                           │
│         ┌──────────────────────┘  │  │  └────────────────────┐     │
│         │                         │  │                        │     │
│  ┌──────▼──────┐  ┌───────────────▼┐ │ ┌─────────────────┐  │     │
│  │    META     │  │    TIKTOK       │ │ │    LINKEDIN     │  │     │
│  │ Graph API   │  │ Content Posting │ │ │  UGC Posts API  │  │     │
│  │ Instagram + │  │    API v2       │ │ │                 │  │     │
│  │ Facebook    │  └────────────────┘ │ └─────────────────┘  │     │
│  └─────────────┘          ┌──────────▼───────────┐           │     │
│                            │    YOUTUBE DATA API  │           │     │
│                            │       v3 (Shorts)    │           │     │
│                            └──────────────────────┘           │     │
│                                                               │     │
│           ┌───────────────────────────────────────────────────┘     │
│           │  S3-Compatible Storage (assets + thumbnails)            │
│           └─────────────────────────────────────────────────────────│
└─────────────────────────────────────────────────────────────────────┘
```

---

## 2. FOLDER STRUCTURE

```
debiso-publish/
├── prisma/
│   ├── schema.prisma              # Database schema
│   └── migrations/                # Auto-generated migrations
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/ # NextAuth routes
│   │   │   ├── canva/publish/      # Canva publish extension receiver
│   │   │   ├── upload/             # Asset upload endpoint
│   │   │   ├── posts/              # CRUD + approval + scheduling
│   │   │   ├── social/             # OAuth connect/disconnect
│   │   │   └── analytics/          # Platform analytics fetch
│   │   ├── dashboard/
│   │   │   ├── page.tsx            # Main dashboard
│   │   │   ├── queue/page.tsx      # Draft/scheduled queue
│   │   │   ├── calendar/page.tsx   # Content calendar
│   │   │   ├── analytics/page.tsx  # Analytics dashboard
│   │   │   ├── upload/page.tsx     # Import page
│   │   │   └── settings/
│   │   │       └── accounts/page.tsx # Social account connections
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ui/                     # Buttons, inputs, modals
│   │   ├── layout/                 # Sidebar, header, nav
│   │   ├── posts/                  # PostCard, PostEditor, Queue
│   │   └── analytics/              # Charts, metric cards
│   ├── lib/
│   │   ├── crypto.ts               # Token encryption/decryption
│   │   ├── storage.ts              # S3/local file upload helpers
│   │   ├── audit.ts                # Audit log helper
│   │   ├── logger.ts               # Winston/pino logger
│   │   ├── rate-limit.ts           # Rate limit middleware
│   │   ├── queue/
│   │   │   └── publish-queue.ts    # BullMQ queue instance
│   │   ├── publishers/
│   │   │   ├── meta.ts             # Instagram + Facebook
│   │   │   ├── tiktok.ts           # TikTok
│   │   │   ├── youtube-linkedin.ts # YouTube + LinkedIn
│   │   │   └── index.ts            # Publisher registry
│   │   └── validators/
│   │       └── platform.ts         # Platform format validators
│   ├── hooks/
│   │   ├── usePosts.ts
│   │   └── useAnalytics.ts
│   └── types/
│       └── index.ts
├── workers/
│   └── publish-worker.ts           # BullMQ worker process
├── tests/
│   ├── unit/
│   │   └── all.test.ts             # Validators, crypto, retry logic
│   ├── api/
│   │   └── posts.test.ts           # API route tests
│   └── e2e/
│       └── publish-workflow.spec.ts # Playwright full workflow test
├── scripts/
│   └── seed.ts                     # Database seed for dev
├── public/
│   └── logo.png
├── .env.example
├── .env.local                      # ← YOUR REAL SECRETS (gitignored)
├── next.config.ts
├── package.json
├── jest.config.js
├── playwright.config.ts
└── README.md
```

---

## 3. LOCAL SETUP (Step by Step)

### Prerequisites
- Node.js ≥ 20
- PostgreSQL ≥ 15 running locally
- Redis ≥ 7 running locally
- pnpm (recommended) or npm

### Step 1 — Clone and install
```bash
git clone <your-repo-url> debiso-publish
cd debiso-publish
pnpm install
```

### Step 2 — Configure environment
```bash
cp .env.example .env.local
# Edit .env.local with your real values
```

Generate secrets:
```bash
openssl rand -base64 32   # → NEXTAUTH_SECRET
openssl rand -hex 32      # → TOKEN_ENCRYPTION_KEY
```

### Step 3 — Database setup
```bash
# Make sure PostgreSQL is running
createdb debiso_publish

# Push schema
pnpm prisma db push

# Seed dev data
pnpm ts-node scripts/seed.ts
```

### Step 4 — Start Redis
```bash
redis-server
```

### Step 5 — Start the app
```bash
# Terminal 1: Next.js dev server
pnpm dev

# Terminal 2: Queue worker
pnpm ts-node workers/publish-worker.ts
```

App runs at: http://localhost:3000

### Step 6 — Run tests
```bash
pnpm jest                  # Unit + API tests
pnpm playwright test       # E2E tests (app must be running)
```

---

## 4. ADDING REAL API CREDENTIALS

### Meta (Instagram + Facebook)
1. Go to https://developers.facebook.com → Create App → Business type
2. Add **Instagram Graph API** and **Pages API** products
3. Set permissions: `instagram_content_publish`, `pages_manage_posts`, `pages_read_engagement`
4. Add `META_APP_ID` and `META_APP_SECRET` to `.env.local`
5. Set redirect URI to `https://yourdomain.com/api/auth/callback/meta`
6. Submit for app review for production access

### TikTok
1. Go to https://developers.tiktok.com → Create App
2. Request **Content Posting API** access (requires review)
3. Set scopes: `video.upload`, `video.publish`
4. Add `TIKTOK_CLIENT_KEY` and `TIKTOK_CLIENT_SECRET`

### YouTube
1. Go to https://console.cloud.google.com → APIs & Services → Credentials
2. Enable **YouTube Data API v3**
3. Create OAuth 2.0 Client ID (Web application)
4. Add authorized redirect URI
5. Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`

### LinkedIn
1. Go to https://www.linkedin.com/developers/apps → Create App
2. Request **Share on LinkedIn** and **Sign In with LinkedIn** products
3. Add scopes: `w_member_social`, `r_liteprofile`
4. Add `LINKEDIN_CLIENT_ID` and `LINKEDIN_CLIENT_SECRET`

### Canva Publish Extension
1. Go to https://www.canva.com/developers → Create Integration → Publish extension
2. Set your publish URL: `https://yourdomain.com/api/canva/publish`
3. Copy the webhook secret to `CANVA_WEBHOOK_SECRET`

---

## 5. CAPCUT NOTE (IMPORTANT)

**CapCut does not offer a public Content Posting API.** Direct automation is not possible without violating their terms. The correct workflow is:

1. Export your finished video from CapCut (MP4, typically 9:16)
2. Either:
   - **Upload manually** via the Upload page in this dashboard
   - **Sync via cloud**: Export to Google Drive → use the Google Drive import connector
   - **Watch folder** (advanced): Set up a local folder watch script that auto-imports new MP4 files
3. Once the file is in the asset library, proceed with scheduling as normal.

---

## 6. DEPLOYMENT

### Docker (recommended for production)
```dockerfile
# Dockerfile (create this file)
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npx prisma generate
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

### With docker-compose
```yaml
version: '3.9'
services:
  app:
    build: .
    ports: ['3000:3000']
    env_file: .env.production
    depends_on: [postgres, redis]
  
  worker:
    build: .
    command: npx ts-node workers/publish-worker.ts
    env_file: .env.production
    depends_on: [postgres, redis]
  
  postgres:
    image: postgres:15
    volumes: ['pgdata:/var/lib/postgresql/data']
    environment:
      POSTGRES_DB: debiso_publish
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
  
  redis:
    image: redis:7-alpine
    volumes: ['redisdata:/data']

volumes:
  pgdata:
  redisdata:
```

### Cloud options
- **Vercel** (app) + **Railway/Render** (Postgres + Redis) + **Railway** (worker)
- **Fly.io** (full stack including worker as separate machine)
- **AWS**: ECS/Fargate (app + worker), RDS (PostgreSQL), ElastiCache (Redis), S3 (storage)
