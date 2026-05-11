// Debiso Best Makerlab — Content Publishing System
// Database: PostgreSQL via Prisma ORM

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ─── USERS ───────────────────────────────────────────────────────────────────

model User {
  id            String   @id @default(cuid())
  email         String   @unique
  name          String?
  image         String?
  role          UserRole @default(CREATOR)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  accounts      SocialAccount[]
  assets        ContentAsset[]
  posts         ContentPost[]
  auditLogs     AuditLog[]

  @@map("users")
}

enum UserRole {
  ADMIN
  CREATOR
  VIEWER
}

// ─── SOCIAL ACCOUNTS ─────────────────────────────────────────────────────────

model SocialAccount {
  id              String          @id @default(cuid())
  userId          String
  platform        Platform
  platformUserId  String
  username        String?
  displayName     String?
  accessToken     String          // encrypted at rest
  refreshToken    String?         // encrypted at rest
  tokenExpiresAt  DateTime?
  scopes          String[]
  isActive        Boolean         @default(true)
  connectedAt     DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  user            User            @relation(fields: [userId], references: [id], onDelete: Cascade)
  posts           ContentPost[]

  @@unique([userId, platform, platformUserId])
  @@map("social_accounts")
}

enum Platform {
  INSTAGRAM
  FACEBOOK
  TIKTOK
  YOUTUBE
  LINKEDIN
  PINTEREST
  TWITTER_X
}

// ─── CONTENT ASSETS ──────────────────────────────────────────────────────────

model ContentAsset {
  id            String        @id @default(cuid())
  userId        String
  source        AssetSource
  originalName  String
  mimeType      String
  sizeBytes     BigInt
  storageKey    String        @unique   // S3 key or local path
  cdnUrl        String?
  thumbnailUrl  String?
  width         Int?
  height        Int?
  durationSecs  Float?
  canvaDesignId String?
  capCutJobId   String?
  metadata      Json?
  createdAt     DateTime      @default(now())

  user          User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  posts         ContentPost[]

  @@map("content_assets")
}

enum AssetSource {
  CANVA
  CAPCUT
  GOOGLE_DRIVE
  LOCAL_UPLOAD
  URL_IMPORT
}

// ─── CONTENT POSTS ───────────────────────────────────────────────────────────

model ContentPost {
  id              String          @id @default(cuid())
  userId          String
  assetId         String?
  title           String?
  caption         String?
  hashtags        String[]
  status          PostStatus      @default(DRAFT)
  scheduledAt     DateTime?
  publishedAt     DateTime?
  failedAt        DateTime?
  retryCount      Int             @default(0)
  maxRetries      Int             @default(3)
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  user            User            @relation(fields: [userId], references: [id], onDelete: Cascade)
  asset           ContentAsset?   @relation(fields: [assetId], references: [id])
  socialAccount   SocialAccount?  @relation(fields: [socialAccountId], references: [id])
  socialAccountId String?
  variants        PlatformVariant[]
  jobs            PublishingJob[]

  @@map("content_posts")
}

enum PostStatus {
  DRAFT
  PENDING_APPROVAL
  APPROVED
  SCHEDULED
  PUBLISHING
  POSTED
  FAILED
  CANCELLED
}

// ─── PLATFORM VARIANTS ───────────────────────────────────────────────────────

model PlatformVariant {
  id              String          @id @default(cuid())
  postId          String
  platform        Platform
  caption         String?
  hashtags        String[]
  additionalData  Json?           // platform-specific fields (e.g. firstComment, coverTime)
  platformPostId  String?         // ID returned by platform after publish
  platformUrl     String?
  status          PostStatus      @default(DRAFT)
  errorMessage    String?
  publishedAt     DateTime?
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  post            ContentPost     @relation(fields: [postId], references: [id], onDelete: Cascade)
  jobs            PublishingJob[]
  analytics       AnalyticsSnapshot[]

  @@unique([postId, platform])
  @@map("platform_post_variants")
}

// ─── PUBLISHING JOBS ─────────────────────────────────────────────────────────

model PublishingJob {
  id              String        @id @default(cuid())
  postId          String
  variantId       String?
  platform        Platform
  jobType         JobType       @default(PUBLISH)
  status          JobStatus     @default(PENDING)
  scheduledAt     DateTime?
  startedAt       DateTime?
  completedAt     DateTime?
  errorMessage    String?
  errorCode       String?
  requestPayload  Json?
  responsePayload Json?
  attempt         Int           @default(1)
  createdAt       DateTime      @default(now())

  post            ContentPost   @relation(fields: [postId], references: [id], onDelete: Cascade)
  variant         PlatformVariant? @relation(fields: [variantId], references: [id])

  @@map("publishing_jobs")
}

enum JobType {
  PUBLISH
  RETRY
  DELETE
  FETCH_ANALYTICS
}

enum JobStatus {
  PENDING
  RUNNING
  SUCCESS
  FAILED
  CANCELLED
}

// ─── ANALYTICS SNAPSHOTS ─────────────────────────────────────────────────────

model AnalyticsSnapshot {
  id              String          @id @default(cuid())
  variantId       String
  snapshotAt      DateTime        @default(now())
  impressions     Int?
  reach           Int?
  likes           Int?
  comments        Int?
  shares          Int?
  saves           Int?
  clicks          Int?
  videoViews      Int?
  watchTimeSeconds Float?
  engagementRate  Float?
  rawData         Json?

  variant         PlatformVariant @relation(fields: [variantId], references: [id], onDelete: Cascade)

  @@map("analytics_snapshots")
}

// ─── AUDIT LOGS ──────────────────────────────────────────────────────────────

model AuditLog {
  id          String      @id @default(cuid())
  userId      String?
  action      String
  entity      String?
  entityId    String?
  detail      Json?
  ipAddress   String?
  userAgent   String?
  createdAt   DateTime    @default(now())

  user        User?       @relation(fields: [userId], references: [id])

  @@map("audit_logs")
}
