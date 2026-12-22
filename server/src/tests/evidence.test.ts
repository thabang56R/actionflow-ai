import { describe, it, expect } from "vitest";

import { verifyExtraction } from
  "../services/evidence.service.js";

import type { AIExtraction } from
  "../schemas/ai.schema.js";

describe("AI source evidence verification", () => {
  const notes =
    "Alex must complete API tests by 2027-01-05. " +
    "Someone should review documentation.";

  const extraction: AIExtraction = {
    summary: "API testing and documentation review.",
    actionItems: [
      {
        title: "Complete API tests",
        owner: "Alex",
        dueDate: "2027-01-05",
        priority: "HIGH",
        sourceEvidence:
          "Alex must complete API tests by 2027-01-05.",
      },
    ],
  };

  it("verifies evidence found in the original notes", () => {
    const result = verifyExtraction(notes, extraction);

    expect(result.actionItems[0]?.evidenceVerified)
      .toBe(true);

    expect(result.quality.verifiedEvidence).toBe(1);
  });

  it("preserves a supported owner and deadline", () => {
    const result = verifyExtraction(notes, extraction);

    expect(result.actionItems[0]?.owner).toBe("Alex");

    expect(result.actionItems[0]?.dueDate)
      .toBe("2027-01-05");

    expect(result.actionItems[0]?.requiresReview)
      .toBe(false);
  });

  it("flags fabricated source evidence", () => {
    const result = verifyExtraction(notes, {
      summary: "Test summary",
      actionItems: [
        {
          title: "Deploy application",
          owner: "Alex",
          dueDate: "2027-01-10",
          priority: "HIGH",
          sourceEvidence:
            "Alex must deploy the application tomorrow.",
        },
      ],
    });

    expect(result.actionItems[0]?.evidenceVerified)
      .toBe(false);

    expect(result.actionItems[0]?.requiresReview)
      .toBe(true);

    expect(result.actionItems[0]?.owner).toBeNull();

    expect(result.actionItems[0]?.dueDate).toBeNull();
  });

  it("removes an unsupported owner", () => {
    const result = verifyExtraction(notes, {
      summary: "Test summary",
      actionItems: [
        {
          title: "Review documentation",
          owner: "Michael",
          dueDate: null,
          priority: "MEDIUM",
          sourceEvidence:
            "Someone should review documentation.",
        },
      ],
    });

    expect(result.actionItems[0]?.owner).toBeNull();

    expect(result.actionItems[0]?.requiresReview)
      .toBe(true);
  });

  it("flags missing owners and deadlines", () => {
    const result = verifyExtraction(notes, {
      summary: "Documentation review.",
      actionItems: [
        {
          title: "Review documentation",
          owner: null,
          dueDate: null,
          priority: "MEDIUM",
          sourceEvidence:
            "Someone should review documentation.",
        },
      ],
    });

    expect(result.quality.needsReview).toBe(1);

    expect(result.actionItems[0]?.warnings)
      .toContain("Owner requires clarification.");

    expect(result.actionItems[0]?.warnings)
      .toContain("Deadline requires clarification.");
  });

  it("flags interpreted dates for human confirmation", () => {
    const result = verifyExtraction(
      "Alex must finish testing tomorrow.",
      {
        summary: "Testing deadline.",
        actionItems: [
          {
            title: "Finish testing",
            owner: "Alex",
            dueDate: "2026-12-23",
            priority: "MEDIUM",
            sourceEvidence:
              "Alex must finish testing tomorrow.",
          },
        ],
      }
    );

    expect(result.actionItems[0]?.requiresReview)
      .toBe(true);

    expect(result.actionItems[0]?.warnings)
      .toContain(
        "Confirm the interpreted deadline against the source."
      );
  });

  it("handles notes without action items", () => {
    const result = verifyExtraction(
      "The weather was pleasant today.",
      {
        summary: "Pleasant weather.",
        actionItems: [],
      }
    );

    expect(result.quality.totalTasks).toBe(0);
    expect(result.quality.needsReview).toBe(0);
  });
});
