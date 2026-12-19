-- Novos produtos: "Seu ano" (previsão anual por trânsitos) e Tarot do amor
ALTER TYPE "UsageKind" ADD VALUE 'YEAR_FORECAST';
ALTER TYPE "UsageKind" ADD VALUE 'LOVE_TAROT';
ALTER TYPE "ReadingKind" ADD VALUE 'YEAR_FORECAST';
ALTER TYPE "ReadingKind" ADD VALUE 'LOVE_TAROT';
