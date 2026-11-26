import { prisma } from "../../config/database.js";
import type { Prisma } from "../../generated/prisma/client.js";
export interface CreateAiExecutionRecord {
  requestId?: string;
  workflowName: string;
  workflowVersion: string;
  modelProvider: string;
  modelName: string;
  inputHash: string;
}

export const aiExecutionsRepository = {
  create(data: CreateAiExecutionRecord) {
    return prisma.aiExecution.create({
      data: {
        ...data,
        status: "running",
      },
    });
  },

  complete(
    id: string,
    data: {
      ticketId: string;
      modelVersion: string | null;
      output: Prisma.InputJsonValue;
      latencyMs: number;
    },
  ) {
    return prisma.aiExecution.update({
      where: { id },
      data: {
        ...data,
        status: "completed",
        completedAt: new Date(),
      },
    });
  },
  fail(
    id: string,
    data: {
      latencyMs: number;
      errorCode: string;
    },
  ) {
    return prisma.aiExecution.update({
      where: { id },
      data: {
        ...data,
        status: "failed",
        completedAt: new Date(),
      },
    });
  },
};
