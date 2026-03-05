-- CreateTable
CREATE TABLE "PostTemplate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Item" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "url" TEXT NOT NULL,
    "comment" TEXT NOT NULL,
    "sourceText" TEXT,
    "status" TEXT NOT NULL DEFAULT 'INBOX',
    "personalityId" TEXT,
    "postTemplateId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Item_personalityId_fkey" FOREIGN KEY ("personalityId") REFERENCES "Personality" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Item_postTemplateId_fkey" FOREIGN KEY ("postTemplateId") REFERENCES "PostTemplate" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Item" ("comment", "createdAt", "id", "personalityId", "sourceText", "status", "updatedAt", "url") SELECT "comment", "createdAt", "id", "personalityId", "sourceText", "status", "updatedAt", "url" FROM "Item";
DROP TABLE "Item";
ALTER TABLE "new_Item" RENAME TO "Item";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
