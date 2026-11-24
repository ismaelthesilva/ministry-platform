-- CreateTable
CREATE TABLE "OriginalSource" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "version" TEXT,
    "license" TEXT NOT NULL,
    "attribution" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OriginalSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OriginalWord" (
    "id" SERIAL NOT NULL,
    "sourceId" TEXT NOT NULL,
    "book" TEXT NOT NULL,
    "chapter" INTEGER NOT NULL,
    "verse" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "translit" TEXT,
    "gloss" TEXT,
    "strongs" TEXT,
    "lemma" TEXT,
    "morph" TEXT,

    CONSTRAINT "OriginalWord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LexiconEntry" (
    "id" SERIAL NOT NULL,
    "sourceId" TEXT NOT NULL,
    "strongs" TEXT NOT NULL,
    "lemma" TEXT NOT NULL,
    "translit" TEXT,
    "morph" TEXT,
    "gloss" TEXT,
    "definition" TEXT,

    CONSTRAINT "LexiconEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MorphCode" (
    "id" SERIAL NOT NULL,
    "sourceId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "expansion" TEXT NOT NULL,

    CONSTRAINT "MorphCode_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OriginalSource_code_key" ON "OriginalSource"("code");

-- CreateIndex
CREATE INDEX "OriginalWord_sourceId_book_chapter_idx" ON "OriginalWord"("sourceId", "book", "chapter");

-- CreateIndex
CREATE INDEX "OriginalWord_strongs_idx" ON "OriginalWord"("strongs");

-- CreateIndex
CREATE UNIQUE INDEX "OriginalWord_sourceId_book_chapter_verse_position_key" ON "OriginalWord"("sourceId", "book", "chapter", "verse", "position");

-- CreateIndex
CREATE INDEX "LexiconEntry_strongs_idx" ON "LexiconEntry"("strongs");

-- CreateIndex
CREATE UNIQUE INDEX "LexiconEntry_sourceId_strongs_key" ON "LexiconEntry"("sourceId", "strongs");

-- CreateIndex
CREATE INDEX "MorphCode_code_idx" ON "MorphCode"("code");

-- CreateIndex
CREATE UNIQUE INDEX "MorphCode_sourceId_code_key" ON "MorphCode"("sourceId", "code");

-- AddForeignKey
ALTER TABLE "OriginalWord" ADD CONSTRAINT "OriginalWord_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "OriginalSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LexiconEntry" ADD CONSTRAINT "LexiconEntry_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "OriginalSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MorphCode" ADD CONSTRAINT "MorphCode_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "OriginalSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

