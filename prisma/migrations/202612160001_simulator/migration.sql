-- CreateTable
CREATE TABLE "Simulation" (
    "legacyId" TEXT,
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "input" JSONB NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Simulation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SimulationDraft" (
    "userId" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "input" JSONB NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SimulationDraft_pkey" PRIMARY KEY ("userId","workspaceId")
);

-- CreateIndex
CREATE INDEX "Simulation_workspaceId_updatedAt_idx" ON "Simulation"("workspaceId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Simulation_workspaceId_legacyId_key" ON "Simulation"("workspaceId", "legacyId");

-- AddForeignKey
ALTER TABLE "Simulation" ADD CONSTRAINT "Simulation_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SimulationDraft" ADD CONSTRAINT "SimulationDraft_userId_workspaceId_fkey" FOREIGN KEY ("userId", "workspaceId") REFERENCES "Membership"("userId", "workspaceId") ON DELETE CASCADE ON UPDATE CASCADE;
