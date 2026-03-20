-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_StandupConfig" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "questions" TEXT NOT NULL,
    "schedule" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "channelName" TEXT NOT NULL,
    "participants" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'America/New_York',
    "questionMode" TEXT NOT NULL DEFAULT 'one_by_one',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_StandupConfig" ("active", "channelId", "channelName", "createdAt", "id", "name", "participants", "questions", "schedule", "timezone", "updatedAt") SELECT "active", "channelId", "channelName", "createdAt", "id", "name", "participants", "questions", "schedule", "timezone", "updatedAt" FROM "StandupConfig";
DROP TABLE "StandupConfig";
ALTER TABLE "new_StandupConfig" RENAME TO "StandupConfig";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
