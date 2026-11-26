import { createHash } from "node:crypto";
import { logger } from "../../config/logger.js";
import { aiExecutionsRepository } from "./ai-executions.repository.js";
import type { Prisma } from "../../generated/prisma/client.js";

export const aiExecutionsService = {
  async start(input: {
    text: string;
    requestId?: string;
  }): Promise<string | null> {
    const inputHash = createHash("sha256").update(input.text).digest("hex");

    try {
      const execution = await aiExecutionsRepository.create({
        requestId: input.requestId,
        workflowName: "rag-ticket-resolution",
        workflowVersion: "rag-resolution-v1",
        modelProvider: "google",
        modelName: "gemini-3.8-flash",
        inputHash,
      });

      return execution.id;
    } catch (error) {
      logger.error(
        { err: error, requestId: input.requestId },
        "Failed to create AI execution record",
      );

      return null;
    }
  },

  async complete(
    executionId: string | null,
    data: {
      ticketId: string;
      modelVersion: string | null;
      output: Prisma.InputJsonValue;
      latencyMs: number;
      requestId?: string;
    },
  ): Promise<void> {
    if (!executionId) return;

    try {
      await aiExecutionsRepository.complete(executionId, {
        ticketId: data.ticketId,
        modelVersion: data.modelVersion,
        output: data.output,
        latencyMs: data.latencyMs,
      });
    } catch (error) {
      logger.error(
        { err: error, requestId: data.requestId, executionId },
        "Failed to complete AI execution record",
      );
    }
  },

  async fail(
    executionId: string | null,
    data: {
      latencyMs: number;
      errorCode: string;
      requestId?: string;
    },
  ): Promise<void> {
    if (!executionId) return;

    try {
      await aiExecutionsRepository.fail(executionId, {
        latencyMs: data.latencyMs,
        errorCode: data.errorCode,
      });
    } catch (error) {
      logger.error(
        { err: error, requestId: data.requestId, executionId },
        "Failed to mark AI execution as failed",
      );
    }
  },
};
