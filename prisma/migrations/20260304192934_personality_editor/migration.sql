-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Personality" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "tonePreset" TEXT NOT NULL DEFAULT 'AUTHENTIC_AUTHORITY',
    "toneRules" TEXT NOT NULL DEFAULT '',
    "styleNotes" TEXT NOT NULL DEFAULT '',
    "structureTemplate" TEXT NOT NULL DEFAULT '',
    "bannedPhrases" TEXT NOT NULL DEFAULT '[]',
    "examples" TEXT NOT NULL DEFAULT '[]',
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Personality" ("bannedPhrases", "createdAt", "examples", "id", "isDefault", "name", "styleNotes", "toneRules", "updatedAt") SELECT "bannedPhrases", "createdAt", "examples", "id", "isDefault", "name", "styleNotes", "toneRules", "updatedAt" FROM "Personality";
DROP TABLE "Personality";
ALTER TABLE "new_Personality" RENAME TO "Personality";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
