import type {
  AIExtraction,
} from "../schemas/ai.schema.js";

function normalise(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function verifyExtraction(
  rawText: string,
  extraction: AIExtraction
) {
  const normalisedNotes = normalise(rawText);

  const actionItems = extraction.actionItems.map(
    (task) => {
      const warnings: string[] = [];

      const evidence = normalise(task.sourceEvidence);

      const evidenceVerified =
        evidence.length > 0 &&
        normalisedNotes.includes(evidence);

      if (!evidenceVerified) {
        warnings.push(
          "Source evidence could not be found in the notes."
        );
      }

      let owner = task.owner;
      let dueDate = task.dueDate;

      if (!evidenceVerified) {
        owner = null;
        dueDate = null;
      }

      if (
        owner &&
        !evidence.includes(normalise(owner))
      ) {
        owner = null;

        warnings.push(
          "Suggested owner is not supported by the quoted evidence."
        );
      }

      if (!owner) {
        warnings.push("Owner requires clarification.");
      }

      if (!dueDate) {
        warnings.push("Deadline requires clarification.");
      } else if (!evidence.includes(dueDate)) {
        warnings.push(
          "Confirm the interpreted deadline against the source."
        );
      }

      return {
        ...task,
        owner,
        dueDate,
        evidenceVerified,
        requiresReview: warnings.length > 0,
        warnings,
      };
    }
  );

  return {
    summary: extraction.summary,
    actionItems,

    quality: {
      totalTasks: actionItems.length,

      verifiedEvidence: actionItems.filter(
        (task) => task.evidenceVerified
      ).length,

      needsReview: actionItems.filter(
        (task) => task.requiresReview
      ).length,
    },
  };
}
