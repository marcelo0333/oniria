-- Mapa do casal (sinastria) e imagens do casal
ALTER TYPE "UsageKind" ADD VALUE 'COUPLE_MAP';
ALTER TYPE "UsageKind" ADD VALUE 'COUPLE_IMAGES';
ALTER TYPE "ReadingKind" ADD VALUE 'COUPLE_MAP';

CREATE TABLE "Partner" (
    "id" TEXT NOT NULL,
    "inviteToken" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT,
    "birthDate" TEXT,
    "birthTime" TEXT,
    "birthPlace" TEXT,
    "birthLat" DOUBLE PRECISION,
    "birthLon" DOUBLE PRECISION,
    "birthTz" TEXT,
    "filledBy" TEXT,
    "filledAt" TIMESTAMP(3),
    "userId" TEXT NOT NULL,
    CONSTRAINT "Partner_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Partner_inviteToken_key" ON "Partner"("inviteToken");
CREATE INDEX "Partner_userId_createdAt_idx" ON "Partner"("userId", "createdAt");
ALTER TABLE "Partner" ADD CONSTRAINT "Partner_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
