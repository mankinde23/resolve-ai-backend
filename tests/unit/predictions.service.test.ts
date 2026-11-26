import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../src/services/ml-client.service.js", () => ({
  predictTicket: vi.fn(),
}));

import { predictTicket } from "../../src/services/ml-client.service.js";
import { classifyTicket } from "../../src/modules/predictions/predictions.service.js";

const mockPredictTicket = vi.mocked(predictTicket);

describe("predictionsService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("forwards ticket text to the ML client", async () => {
    mockPredictTicket.mockResolvedValue({
      predicted_category: "Account",
      model_version: "baseline-v1",
      confidence: 0.91,
      action: "auto_route",
      priority: "normal",
      requires_human_review: false,
      reason: "Prediction confidence meets the routing threshold.",
      severity: "low",
      severity_reason: "No urgent indicators detected.",
      needs_more_information: false,
    });

    const result = await classifyTicket("I cannot reset my account password.");

    expect(mockPredictTicket).toHaveBeenCalledTimes(1);
 expect(mockPredictTicket).toHaveBeenCalledWith(
   "I cannot reset my account password.",
   undefined,
 );

    expect(result.predicted_category).toBe("Account");
    expect(result.model_version).toBe("baseline-v1");
    expect(result.action).toBe("auto_route");
  });

  it("propagates ML client errors", async () => {
    const error = new Error("ML service unavailable");

    mockPredictTicket.mockRejectedValue(error);

    await expect(classifyTicket("I cannot access my account.")).rejects.toThrow(
      "ML service unavailable",
    );
  });
});
