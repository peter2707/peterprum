CREATE TABLE "ServiceMetric" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "route" TEXT NOT NULL,
    "status" INTEGER,
    "durationMs" INTEGER,
    "code" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ServiceMetric_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ServiceMetric_kind_createdAt_idx" ON "ServiceMetric"("kind", "createdAt");
CREATE INDEX "ServiceMetric_route_createdAt_idx" ON "ServiceMetric"("route", "createdAt");