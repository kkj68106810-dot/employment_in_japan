-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    "companyType" TEXT NOT NULL,
    "location" TEXT NOT NULL DEFAULT '',
    "housingAllowance" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Posting" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "position" TEXT NOT NULL,
    "url" TEXT NOT NULL DEFAULT '',
    "source" TEXT NOT NULL,
    "salaryMin" INTEGER,
    "salaryMax" INTEGER,
    "remoteDays" INTEGER,
    "techStack" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "stage" TEXT NOT NULL DEFAULT 'INTEREST',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Posting_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StageEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "postingId" TEXT NOT NULL,
    "fromStage" TEXT,
    "toStage" TEXT NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StageEvent_postingId_fkey" FOREIGN KEY ("postingId") REFERENCES "Posting" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Scout" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "source" TEXT NOT NULL,
    "senderName" TEXT NOT NULL,
    "senderKind" TEXT NOT NULL,
    "companyId" TEXT,
    "receivedAt" DATETIME NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "replied" BOOLEAN NOT NULL DEFAULT false,
    "repliedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Scout_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Company_nameKey_key" ON "Company"("nameKey");

-- CreateIndex
CREATE INDEX "Company_name_idx" ON "Company"("name");

-- CreateIndex
CREATE INDEX "Posting_companyId_idx" ON "Posting"("companyId");

-- CreateIndex
CREATE INDEX "Posting_stage_idx" ON "Posting"("stage");

-- CreateIndex
CREATE INDEX "Posting_source_idx" ON "Posting"("source");

-- CreateIndex
CREATE INDEX "Posting_updatedAt_idx" ON "Posting"("updatedAt");

-- CreateIndex
CREATE INDEX "StageEvent_postingId_createdAt_idx" ON "StageEvent"("postingId", "createdAt");

-- CreateIndex
CREATE INDEX "Scout_companyId_idx" ON "Scout"("companyId");

-- CreateIndex
CREATE INDEX "Scout_receivedAt_idx" ON "Scout"("receivedAt");

-- CreateIndex
CREATE INDEX "Scout_replied_idx" ON "Scout"("replied");

-- CreateIndex
CREATE INDEX "Scout_source_idx" ON "Scout"("source");

