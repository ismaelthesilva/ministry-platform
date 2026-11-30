-- The prophetic plan keeps its daily themes without naming a commentary author
-- or source books. Data only; safe to run more than once. Progress is untouched.

UPDATE "Plan" SET "description" = 'Bíblia + um tema profético para cada dia.'
WHERE "slug" = 'prophetic' AND "language" = 'br';

UPDATE "Plan" SET "description" = 'Bible + a daily prophetic theme.'
WHERE "slug" = 'prophetic' AND "language" = 'en';

UPDATE "DailyReading" AS d
SET "author" = NULL,
    "book" = NULL,
    "title" = regexp_replace(d."title", '^\s*\d+\.\s+', '')
FROM "Plan" AS p
WHERE d."planId" = p."id" AND p."slug" = 'prophetic';
