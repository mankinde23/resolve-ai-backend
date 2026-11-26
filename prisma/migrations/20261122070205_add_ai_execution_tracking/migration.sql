/*
  Warnings:

  - You are about to drop the column `severity_reason` on the `tickets` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "tickets" DROP COLUMN "severity_reason",
ADD COLUMN     "severityReason" VARCHAR(100) NOT NULL DEFAULT 'legacy_ticket_without_severity';

-- CreateTable
CREATE TABLE "ai_executions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ticket_id" UUID,
    "request_id" VARCHAR(128),
    "workflow_name" VARCHAR(100) NOT NULL,
    "workflow_version" VARCHAR(100) NOT NULL,
    "model_provider" VARCHAR(50) NOT NULL,
    "model_name" VARCHAR(100) NOT NULL,
    "model_version" VARCHAR(100),
    "status" VARCHAR(20) NOT NULL DEFAULT 'running',
    "input_hash" CHAR(64) NOT NULL,
    "output" JSONB,
    "latency_ms" INTEGER,
    "error_code" VARCHAR(100),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ(6),

    CONSTRAINT "ai_executions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_ai_executions_created_at" ON "ai_executions"("created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_ai_executions_request_id" ON "ai_executions"("request_id");

-- CreateIndex
CREATE INDEX "idx_ai_executions_ticket_id" ON "ai_executions"("ticket_id");

-- CreateIndex
CREATE INDEX "idx_ai_executions_status_created_at" ON "ai_executions"("status", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "ai_executions" ADD CONSTRAINT "ai_executions_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "tickets"("id") ON DELETE SET NULL ON UPDATE CASCADE;
