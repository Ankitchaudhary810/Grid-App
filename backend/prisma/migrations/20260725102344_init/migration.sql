-- CreateTable
CREATE TABLE "blocks" (
    "id" INTEGER NOT NULL,
    "ownerId" TEXT,
    "color" TEXT,
    "capturedAt" TIMESTAMP(3),

    CONSTRAINT "blocks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "capture_logs" (
    "id" SERIAL NOT NULL,
    "blockId" INTEGER NOT NULL,
    "userId" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "capture_logs_pkey" PRIMARY KEY ("id")
);
