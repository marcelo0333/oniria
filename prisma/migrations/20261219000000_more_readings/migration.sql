-- Tarot sim ou não, baralho cigano, seu dia (pelo mapa) e relatório mensal dos sonhos
ALTER TYPE "UsageKind" ADD VALUE 'YES_NO_TAROT';
ALTER TYPE "UsageKind" ADD VALUE 'GYPSY_DECK';
ALTER TYPE "ReadingKind" ADD VALUE 'YES_NO_TAROT';
ALTER TYPE "ReadingKind" ADD VALUE 'GYPSY_DECK';
ALTER TYPE "ReadingKind" ADD VALUE 'PERSONAL_DAY';
ALTER TYPE "ReadingKind" ADD VALUE 'DREAM_REPORT';
