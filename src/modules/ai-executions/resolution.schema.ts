import { z } from "zod";

export const resolutionResponseSchema = z.object({
  request_id: z.string(),
  predicted_category: z.string().min(1),
  confidence: z.number().min(0).max(1).nullable(),

  severity: z.enum(["critical", "high", "medium", "low", "undetermined"]),

  priority: z.enum(["normal", "high"]),

  action: z.enum(["auto_route", "human_review", "escalate"]),
  requires_human_review: z.boolean(),
  classifier_model_version: z.string().min(1),
  recommendation: z.object({
    summary: z.string(),
    probable_causes: z.array(z.string()),

    troubleshooting_steps: z.array(
      z.object({
        title: z.string(),
        description: z.string(),
        risk: z.string(),
        requires_approval: z.boolean(),
      }),
    ),

    missing_information: z.array(z.string()),
    escalation_recommended: z.boolean(),
    escalation_reason: z.string(),
  }),

  evidence: z.array(
    z.object({
      source_id: z.string(),
      title: z.string(),
      excerpt: z.string(),
      similarity: z.number(),
    }),
  ),

  grounded: z.boolean(),
  workflow_version: z.string(),
  model_name: z.string(),
  embedding_model: z.string(),
  retrieval_count: z.number().int().nonnegative(),
  latency_ms: z.number().int().nonnegative(),
});

export type ResolutionResponse = z.infer<typeof resolutionResponseSchema>;
