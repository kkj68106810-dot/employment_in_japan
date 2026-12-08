-- CreateTable
CREATE TABLE "Posting" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyName" TEXT NOT NULL,
    "position" TEXT NOT NULL,
    "postingUrl" TEXT,
    "sourceSite" TEXT NOT NULL,
    "salaryMinMan" INTEGER,
    "salaryMaxMan" INTEGER,
    "remoteDays" INTEGER,
    "companyType" TEXT NOT NULL,
    "housingAllowance" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "location" TEXT,
    "techStack" TEXT,
    "notes" TEXT,
    "stage" TEXT NOT NULL DEFAULT 'INTEREST',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "StageEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "postingId" TEXT NOT NULL,
    "fromStage" TEXT,
    "toStage" TEXT NOT NULL,
    "changedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "note" TEXT,
    CONSTRAINT "StageEvent_postingId_fkey" FOREIGN KEY ("postingId") REFERENCES "Posting" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Scout" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceSite" TEXT NOT NULL,
    "senderName" TEXT NOT NULL,
    "senderKind" TEXT NOT NULL,
    "postingId" TEXT,
    "companyLabel" TEXT,
    "receivedAt" DATETIME NOT NULL,
    "summary" TEXT NOT NULL,
    "replied" BOOLEAN NOT NULL DEFAULT false,
    "repliedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Scout_postingId_fkey" FOREIGN KEY ("postingId") REFERENCES "Posting" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ResumeVersion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "InterviewNote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "postingId" TEXT NOT NULL,
    "roundLabel" TEXT NOT NULL,
    "happenedAt" DATETIME,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "InterviewNote_postingId_fkey" FOREIGN KEY ("postingId") REFERENCES "Posting" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TimelineEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "occursOn" DATETIME,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "InboundMessage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "externalId" TEXT,
    "source" TEXT NOT NULL,
    "sourceSite" TEXT,
    "receivedAt" DATETIME NOT NULL,
    "subject" TEXT,
    "bodySnippet" TEXT,
    "processedAt" DATETIME,
    "scoutId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "InboundMessage_scoutId_fkey" FOREIGN KEY ("scoutId") REFERENCES "Scout" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PostingUrlSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "postingId" TEXT NOT NULL,
    "fetchedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "rawTitle" TEXT,
    "rawBody" TEXT,
    "parserName" TEXT,
    CONSTRAINT "PostingUrlSnapshot_postingId_fkey" FOREIGN KEY ("postingId") REFERENCES "Posting" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Posting_stage_idx" ON "Posting"("stage");

-- CreateIndex
CREATE INDEX "Posting_updatedAt_idx" ON "Posting"("updatedAt");

-- CreateIndex
CREATE INDEX "StageEvent_postingId_changedAt_idx" ON "StageEvent"("postingId", "changedAt");

-- CreateIndex
CREATE INDEX "Scout_receivedAt_idx" ON "Scout"("receivedAt");

-- CreateIndex
CREATE INDEX "Scout_replied_idx" ON "Scout"("replied");

-- CreateIndex
CREATE INDEX "InterviewNote_postingId_idx" ON "InterviewNote"("postingId");

-- CreateIndex
CREATE INDEX "TimelineEvent_occursOn_idx" ON "TimelineEvent"("occursOn");

-- CreateIndex
CREATE UNIQUE INDEX "InboundMessage_externalId_key" ON "InboundMessage"("externalId");

-- CreateIndex
CREATE UNIQUE INDEX "InboundMessage_scoutId_key" ON "InboundMessage"("scoutId");

-- CreateIndex
CREATE INDEX "PostingUrlSnapshot_postingId_fetchedAt_idx" ON "PostingUrlSnapshot"("postingId", "fetchedAt");
