CREATE TABLE "ConsentRecord" (
  "id" UUID NOT NULL, "userId" UUID NOT NULL, "policy" TEXT NOT NULL, "version" TEXT NOT NULL,
  "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "revokedAt" TIMESTAMP(3),
  CONSTRAINT "ConsentRecord_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ConsentRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "ConsentRecord_userId_policy_acceptedAt_idx" ON "ConsentRecord"("userId", "policy", "acceptedAt");
CREATE TABLE "PrivacyRequest" (
  "id" UUID NOT NULL, "userId" UUID NOT NULL, "type" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'PENDING',
  "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "executeAfter" TIMESTAMP(3), "completedAt" TIMESTAMP(3), "failureReason" TEXT,
  CONSTRAINT "PrivacyRequest_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PrivacyRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "PrivacyRequest_status_executeAfter_idx" ON "PrivacyRequest"("status", "executeAfter");
CREATE INDEX "PrivacyRequest_userId_requestedAt_idx" ON "PrivacyRequest"("userId", "requestedAt");
CREATE TABLE "LegalHold" (
  "id" UUID NOT NULL, "userId" UUID, "resourceType" TEXT, "resourceId" TEXT, "reason" TEXT NOT NULL, "active" BOOLEAN NOT NULL DEFAULT true,
  "createdByUserId" UUID NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "releasedAt" TIMESTAMP(3),
  CONSTRAINT "LegalHold_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "LegalHold_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "LegalHold_userId_active_idx" ON "LegalHold"("userId", "active");
CREATE INDEX "LegalHold_resourceType_resourceId_active_idx" ON "LegalHold"("resourceType", "resourceId", "active");
