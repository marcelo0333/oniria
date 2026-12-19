-- Trilha de boas-vindas: o que a pessoa conta sobre si para personalizar as leituras
ALTER TABLE "User" ADD COLUMN "treatment" TEXT;
ALTER TABLE "User" ADD COLUMN "fullName" TEXT;
ALTER TABLE "User" ADD COLUMN "loveStatus" TEXT;
ALTER TABLE "User" ADD COLUMN "lifeFocus" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "User" ADD COLUMN "dreamRecall" TEXT;
ALTER TABLE "User" ADD COLUMN "recurringDreams" BOOLEAN;
ALTER TABLE "User" ADD COLUMN "dreamThemes" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "User" ADD COLUMN "onboardedAt" TIMESTAMP(3);
