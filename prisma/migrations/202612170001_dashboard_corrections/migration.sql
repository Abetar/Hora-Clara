ALTER TABLE "User" ADD COLUMN "startPage" TEXT NOT NULL DEFAULT 'dashboard';
ALTER TABLE "User" ADD CONSTRAINT "User_startPage_check" CHECK ("startPage" IN ('dashboard','documents','hours','summary','clients','expenses','simulator'));
ALTER TABLE "FinancialDocument" ADD COLUMN "correctionOfId" TEXT;
CREATE INDEX "FinancialDocument_workspaceId_correctionOfId_idx" ON "FinancialDocument"("workspaceId","correctionOfId");
ALTER TABLE "FinancialDocument" ADD CONSTRAINT "FinancialDocument_correctionOfId_fkey" FOREIGN KEY ("workspaceId","correctionOfId") REFERENCES "FinancialDocument"("workspaceId","id") ON DELETE RESTRICT ON UPDATE NO ACTION;
