-- Passage de la clé primaire User.id de INTEGER autoincrement à TEXT (UUID).
-- SQLite ne permet pas d'altérer une clé primaire : on recrée la table.
-- Les lignes existantes reçoivent un UUID v4 généré en SQL pour ne pas
-- conserver d'identifiants séquentiels devinables.
PRAGMA foreign_keys=OFF;

-- RedefineTables
CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "birthDate" DATETIME NOT NULL,
    "city" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "avatar" TEXT NOT NULL,
    "company" TEXT NOT NULL,
    "jobPosition" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO "new_User" ("id", "firstName", "lastName", "birthDate", "city", "country", "avatar", "company", "jobPosition", "mobile", "username", "email", "password", "role", "createdAt")
SELECT
    lower(
        hex(randomblob(4)) || '-' ||
        hex(randomblob(2)) || '-4' ||
        substr(hex(randomblob(2)), 2) || '-' ||
        substr('89ab', (abs(random()) % 4) + 1, 1) ||
        substr(hex(randomblob(2)), 2) || '-' ||
        hex(randomblob(6))
    ),
    "firstName", "lastName", "birthDate", "city", "country", "avatar", "company", "jobPosition", "mobile", "username", "email", "password", "role", "createdAt"
FROM "User";

DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

PRAGMA foreign_keys=ON;
