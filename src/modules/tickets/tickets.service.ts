import { ApiError } from "../../lib/api-error.js";
import {
  predictTicket,
  resolveTicket,
} from "../../services/ml-client.service.js";
import { aiExecutionsService } from "../ai-executions/ai-executions.service.js";
import { ticketsRepository } from "./tickets.repository.js";
import type { Prisma } from "../../generated/prisma/client.js";

export const ticketsService = {
  async create(text: string, requestId?: string) {
    // Step 1: Run the existing classifier and deterministic triage.
    const prediction = await predictTicket(text, requestId);

    // Step 2: Save the ticket before attempting Gemini resolution.
    const ticket = await ticketsRepository.create({
      text,
      predictedCategory: prediction.predicted_category,
      modelVersion: prediction.model_version,
      confidence: prediction.confidence,
      action: prediction.action,
      priority: prediction.priority,
      requiresHumanReview: prediction.requires_human_review,
      reason: prediction.reason,
      severity: prediction.severity,
      severityReason: prediction.severity_reason,
      needsMoreInformation: prediction.needs_more_information,
    });

    // Step 3: Start a separate execution record for RAG resolution.
    const startedAt = Date.now();

    const executionId = await aiExecutionsService.start({
      text,
      requestId,
    });

    // Step 4: Attempt Gemini resolution.
    try {
      const resolution = await resolveTicket(text, requestId);

      // Step 5: Record successful AI execution.
      await aiExecutionsService.complete(executionId, {
        ticketId: ticket.id,
        modelVersion: resolution.classifier_model_version,
        output: JSON.parse(JSON.stringify(resolution)) as Prisma.InputJsonValue,
        latencyMs: Date.now() - startedAt,
        requestId,
      });

      return {
        ...ticket,
        aiResolution: resolution,
        resolutionStatus: "completed" as const,
      };
    } catch (error) {
      // Gemini failure must not prevent ticket submission.
      await aiExecutionsService.fail(executionId, {
        latencyMs: Date.now() - startedAt,
        errorCode: "AI_RESOLUTION_FAILED",
        requestId,
      });

      return {
        ...ticket,
        aiResolution: null,
        resolutionStatus: "unavailable" as const,
      };
    }
  },

  async list(limit: number, offset: number) {
    const [items, total] = await Promise.all([
      ticketsRepository.findMany({ limit, offset }),
      ticketsRepository.count(),
    ]);

    return {
      items,
      pagination: {
        limit,
        offset,
        total,
        hasMore: offset + items.length < total,
      },
    };
  },

  async getById(id: string) {
    const ticket = await ticketsRepository.findById(id);

    if (!ticket) {
      throw new ApiError(404, "TICKET_NOT_FOUND", "Ticket not found.");
    }

    return ticket;
  },
};
