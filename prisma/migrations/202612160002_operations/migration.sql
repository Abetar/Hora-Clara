BEGIN;
-- CreateTable
CREATE TABLE "Client" (
    "legacyId" TEXT,
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL DEFAULT '',
    "rate" DECIMAL(20,2),
    "fiscal" JSONB NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "Client_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Project" (
    "legacyId" TEXT,
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TimeEntry" (
    "legacyId" TEXT,
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "projectId" TEXT,
    "date" TEXT NOT NULL,
    "task" TEXT NOT NULL,
    "hours" DECIMAL(12,4) NOT NULL,
    "billed" DECIMAL(12,4) NOT NULL,
    "rate" DECIMAL(20,2) NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "TimeEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Expense" (
    "legacyId" TEXT,
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "clientId" TEXT,
    "projectId" TEXT,
    "name" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "end" TEXT NOT NULL DEFAULT '',
    "frequency" TEXT NOT NULL DEFAULT 'ONCE',
    "qty" DECIMAL(12,4) NOT NULL,
    "unit" DECIMAL(20,2) NOT NULL,
    "vat" DECIMAL(10,6) NOT NULL,
    "recharge" BOOLEAN NOT NULL DEFAULT false,
    "deductible" BOOLEAN NOT NULL DEFAULT true,
    "creditable" BOOLEAN NOT NULL DEFAULT true,
    "revision" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "Expense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinancialDocument" (
    "creationKey" TEXT,
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'BILL',
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "clientId" TEXT NOT NULL,
    "projectId" TEXT,
    "date" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "folio" TEXT,
    "input" JSONB NOT NULL,
    "snapshot" JSONB,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "receiptPaymentId" TEXT,
    "legacyId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinancialDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillingClaim" (
    "workspaceId" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,

    CONSTRAINT "BillingClaim_pkey" PRIMARY KEY ("workspaceId","source")
);

-- CreateTable
CREATE TABLE "DocumentPayment" (
    "legacyId" TEXT,
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "amount" DECIMAL(20,2) NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "requestId" TEXT NOT NULL,

    CONSTRAINT "DocumentPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExpensePayment" (
    "legacyId" TEXT,
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "expenseId" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "amount" DECIMAL(20,2) NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "requestId" TEXT NOT NULL,

    CONSTRAINT "ExpensePayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkspaceSettings" (
    "workspaceId" TEXT NOT NULL,
    "input" JSONB NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "WorkspaceSettings_pkey" PRIMARY KEY ("workspaceId")
);

-- CreateTable
CREATE TABLE "DocumentTemplate" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "input" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "DocumentTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentSequence" (
    "workspaceId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "next" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "DocumentSequence_pkey" PRIMARY KEY ("workspaceId","type","year")
);

-- CreateTable
CREATE TABLE "WorkTimer" (
    "userId" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3),
    "elapsedMs" BIGINT NOT NULL DEFAULT 0,
    "revision" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "WorkTimer_pkey" PRIMARY KEY ("userId","workspaceId")
);

-- CreateTable
CREATE TABLE "DiscountPreset" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "input" JSONB NOT NULL,

    CONSTRAINT "DiscountPreset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Client_workspaceId_id_key" ON "Client"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Client_workspaceId_legacyId_key" ON "Client"("workspaceId", "legacyId");

-- CreateIndex
CREATE UNIQUE INDEX "Client_workspaceId_name_key" ON "Client"("workspaceId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Project_workspaceId_id_key" ON "Project"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Project_workspaceId_legacyId_key" ON "Project"("workspaceId", "legacyId");

-- CreateIndex
CREATE UNIQUE INDEX "Project_workspaceId_clientId_id_key" ON "Project"("workspaceId", "clientId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Project_workspaceId_clientId_name_key" ON "Project"("workspaceId", "clientId", "name");

-- CreateIndex
CREATE INDEX "TimeEntry_workspaceId_date_idx" ON "TimeEntry"("workspaceId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "TimeEntry_workspaceId_id_key" ON "TimeEntry"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "TimeEntry_workspaceId_legacyId_key" ON "TimeEntry"("workspaceId", "legacyId");

-- CreateIndex
CREATE UNIQUE INDEX "Expense_workspaceId_id_key" ON "Expense"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Expense_workspaceId_legacyId_key" ON "Expense"("workspaceId", "legacyId");

-- CreateIndex
CREATE INDEX "FinancialDocument_workspaceId_period_idx" ON "FinancialDocument"("workspaceId", "period");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialDocument_workspaceId_id_key" ON "FinancialDocument"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialDocument_workspaceId_folio_key" ON "FinancialDocument"("workspaceId", "folio");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialDocument_workspaceId_creationKey_key" ON "FinancialDocument"("workspaceId", "creationKey");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialDocument_workspaceId_receiptPaymentId_key" ON "FinancialDocument"("workspaceId", "receiptPaymentId");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialDocument_workspaceId_legacyId_key" ON "FinancialDocument"("workspaceId", "legacyId");

-- CreateIndex
CREATE INDEX "DocumentPayment_workspaceId_date_idx" ON "DocumentPayment"("workspaceId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentPayment_workspaceId_id_key" ON "DocumentPayment"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentPayment_workspaceId_legacyId_key" ON "DocumentPayment"("workspaceId", "legacyId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentPayment_workspaceId_requestId_key" ON "DocumentPayment"("workspaceId", "requestId");

-- CreateIndex
CREATE INDEX "ExpensePayment_workspaceId_date_idx" ON "ExpensePayment"("workspaceId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "ExpensePayment_workspaceId_id_key" ON "ExpensePayment"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ExpensePayment_workspaceId_legacyId_key" ON "ExpensePayment"("workspaceId", "legacyId");

-- CreateIndex
CREATE UNIQUE INDEX "ExpensePayment_workspaceId_requestId_key" ON "ExpensePayment"("workspaceId", "requestId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentTemplate_workspaceId_id_key" ON "DocumentTemplate"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "DiscountPreset_workspaceId_id_key" ON "DiscountPreset"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "DiscountPreset_workspaceId_name_key" ON "DiscountPreset"("workspaceId", "name");

-- AddForeignKey
ALTER TABLE "Client" ADD CONSTRAINT "Client_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_workspaceId_clientId_fkey" FOREIGN KEY ("workspaceId", "clientId") REFERENCES "Client"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimeEntry" ADD CONSTRAINT "TimeEntry_workspaceId_clientId_fkey" FOREIGN KEY ("workspaceId", "clientId") REFERENCES "Client"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimeEntry" ADD CONSTRAINT "TimeEntry_workspaceId_clientId_projectId_fkey" FOREIGN KEY ("workspaceId", "clientId", "projectId") REFERENCES "Project"("workspaceId", "clientId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimeEntry" ADD CONSTRAINT "TimeEntry_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_workspaceId_clientId_fkey" FOREIGN KEY ("workspaceId", "clientId") REFERENCES "Client"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_workspaceId_clientId_projectId_fkey" FOREIGN KEY ("workspaceId", "clientId", "projectId") REFERENCES "Project"("workspaceId", "clientId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialDocument" ADD CONSTRAINT "FinancialDocument_workspaceId_clientId_fkey" FOREIGN KEY ("workspaceId", "clientId") REFERENCES "Client"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialDocument" ADD CONSTRAINT "FinancialDocument_workspaceId_clientId_projectId_fkey" FOREIGN KEY ("workspaceId", "clientId", "projectId") REFERENCES "Project"("workspaceId", "clientId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialDocument" ADD CONSTRAINT "FinancialDocument_workspaceId_receiptPaymentId_fkey" FOREIGN KEY ("workspaceId", "receiptPaymentId") REFERENCES "DocumentPayment"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialDocument" ADD CONSTRAINT "FinancialDocument_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingClaim" ADD CONSTRAINT "BillingClaim_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingClaim" ADD CONSTRAINT "BillingClaim_workspaceId_documentId_fkey" FOREIGN KEY ("workspaceId", "documentId") REFERENCES "FinancialDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentPayment" ADD CONSTRAINT "DocumentPayment_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentPayment" ADD CONSTRAINT "DocumentPayment_workspaceId_documentId_fkey" FOREIGN KEY ("workspaceId", "documentId") REFERENCES "FinancialDocument"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExpensePayment" ADD CONSTRAINT "ExpensePayment_workspaceId_expenseId_fkey" FOREIGN KEY ("workspaceId", "expenseId") REFERENCES "Expense"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExpensePayment" ADD CONSTRAINT "ExpensePayment_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceSettings" ADD CONSTRAINT "WorkspaceSettings_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentTemplate" ADD CONSTRAINT "DocumentTemplate_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentSequence" ADD CONSTRAINT "DocumentSequence_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkTimer" ADD CONSTRAINT "WorkTimer_userId_workspaceId_fkey" FOREIGN KEY ("userId", "workspaceId") REFERENCES "Membership"("userId", "workspaceId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscountPreset" ADD CONSTRAINT "DiscountPreset_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;


ALTER TABLE "Client" ADD CONSTRAINT "Client_rate_nonnegative" CHECK ("rate" IS NULL OR "rate" >= 0);
CREATE UNIQUE INDEX "Client_workspace_normalized_name_key" ON "Client" ("workspaceId", lower(btrim("name")));
ALTER TABLE "TimeEntry" ADD CONSTRAINT "TimeEntry_valid_hours" CHECK ("hours" > 0 AND "hours" <= 10000 AND "billed" >= 0 AND "billed" <= "hours" AND "rate" >= 0);
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_valid_amounts" CHECK ("qty" > 0 AND "unit" >= 0 AND "vat" BETWEEN 0 AND 100 AND "frequency" IN ('ONCE','MONTHLY','ANNUAL'));
ALTER TABLE "FinancialDocument" ADD CONSTRAINT "FinancialDocument_valid_state" CHECK ("type" IN ('BILL','QUOTE','RECEIPT') AND "status" IN ('DRAFT','ISSUED','CANCELLED'));
ALTER TABLE "DocumentPayment" ADD CONSTRAINT "DocumentPayment_positive" CHECK ("amount" > 0);
ALTER TABLE "ExpensePayment" ADD CONSTRAINT "ExpensePayment_positive" CHECK ("amount" > 0);
ALTER TABLE "WorkTimer" ADD CONSTRAINT "WorkTimer_nonnegative" CHECK ("elapsedMs" >= 0);
ALTER TABLE "DocumentSequence" ADD CONSTRAINT "DocumentSequence_positive" CHECK ("next" >= 1);

COMMIT;
