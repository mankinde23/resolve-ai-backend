import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { ApiError } from "../lib/api-error.js";

import {
  predictionResponseSchema,
  type PredictionResponse,
} from "../modules/predictions/predictions.schema.js";

import {
  resolutionResponseSchema,
  type ResolutionResponse,
} from "../modules/ai-executions/resolution.schema.js";

async function postToMlService<T>(
  endpoint: string,
  text: string,
  requestId: string | undefined,
  timeoutMs: number,
  schema: { safeParse: (data: unknown) => any },
  operation: string,
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${env.ML_SERVICE_URL}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(requestId ? { "X-Request-ID": requestId } : {}),
      },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const timedOut =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");

    logger.warn(
      { requestId, timedOut, err: error, operation },
      "ML service request failed",
    );

    throw new ApiError(
      timedOut ? 504 : 503,
      timedOut ? "ML_SERVICE_TIMEOUT" : "ML_SERVICE_UNAVAILABLE",
      timedOut
        ? "The AI service took too long to respond."
        : "The AI service is currently unavailable.",
    );
  }

  if (!response.ok) {
    const responseText = await response.text().catch(() => "");

    logger.warn(
      {
        requestId,
        status: response.status,
        operation,
        response: responseText.slice(0, 1000),
      },
      "ML service returned a non-success response",
    );

    throw new ApiError(
      502,
      "ML_SERVICE_ERROR",
      "The AI service could not process the ticket.",
    );
  }

  let body: unknown;

  try {
    body = await response.json();
  } catch {
    throw new ApiError(
      502,
      "INVALID_ML_RESPONSE",
      "The AI service returned invalid JSON.",
    );
  }

  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    logger.error(
      {
        requestId,
        operation,
        issues: parsed.error.issues,
      },
      "ML service response did not match the expected schema",
    );

    throw new ApiError(
      502,
      "INVALID_ML_RESPONSE",
      "The AI service returned an unexpected response.",
    );
  }

  return parsed.data as T;
}

export function predictTicket(
  text: string,
  requestId?: string,
): Promise<PredictionResponse> {
  return postToMlService<PredictionResponse>(
    "/predict",
    text,
    requestId,
    env.ML_SERVICE_TIMEOUT_MS,
    predictionResponseSchema,
    "classification",
  );
}

export function resolveTicket(
  text: string,
  requestId?: string,
): Promise<ResolutionResponse> {
  return postToMlService<ResolutionResponse>(
    "/resolve",
    text,
    requestId,
    env.AI_RESOLUTION_TIMEOUT_MS,
    resolutionResponseSchema,
    "resolution",
  );
}
