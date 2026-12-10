-- CreateTable
CREATE TABLE "IngestedMessage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "messageKey" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "subject" TEXT NOT NULL DEFAULT '',
    "receivedAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "IngestedMessage_messageKey_key" ON "IngestedMessage"("messageKey");

-- CreateIndex
CREATE INDEX "IngestedMessage_receivedAt_idx" ON "IngestedMessage"("receivedAt");
