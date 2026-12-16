CREATE TABLE "DataSharingGrant" (
 "workspaceId" TEXT NOT NULL,
 "scope" TEXT NOT NULL,
 "subjectId" TEXT NOT NULL DEFAULT '',
 "enabled" BOOLEAN NOT NULL DEFAULT false,
 "noticeVersion" TEXT NOT NULL,
 "controllerFingerprint" TEXT NOT NULL,
 "actorId" TEXT NOT NULL,
 "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "DataSharingGrant_pkey" PRIMARY KEY ("workspaceId", "scope", "subjectId"),
 CONSTRAINT "DataSharingGrant_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 CONSTRAINT "DataSharingGrant_scope_check" CHECK (("scope"='OPERATIONS' AND "subjectId"='') OR ("scope"='PROSPECTING' AND length("subjectId")>0))
);
