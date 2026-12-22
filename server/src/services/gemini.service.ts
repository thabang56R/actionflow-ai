import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

import {
  aiExtractionSchema,
  type AnalyseNotesInput,
} from "../schemas/ai.schema.js";

import {
  EXTRACTION_SYSTEM_PROMPT,
  buildExtractionPrompt,
} from "./ai-prompt.js";

import { verifyExtraction } from "./evidence.service.js";
import { ServiceError } from "./organiser.service.js";

export type AIProvider = (
  input: AnalyseNotesInput
) => Promise<string>;

export async function generateWithGemini(
  input: AnalyseNotesInput
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;

  const model = process.env.GEMINI_MODEL ||
    "gemini-3.5-flash-lite";

  if (!apiKey) {
    throw new ServiceError(
      503,
      "AI service is not configured."
    );
  }

  const ai = new GoogleGenAI({ apiKey });

  try {
    const response = await ai.models.generateContent({
      model,

      contents: buildExtractionPrompt(
        input.rawText,
        input.referenceDate
      ),

      config: {
        systemInstruction: EXTRACTION_SYSTEM_PROMPT,
        temperature: 0.1,
        responseMimeType: "application/json",

        responseJsonSchema: {
          type: "object",
          properties: {
            summary: {
              type: "string",
            },

            actionItems: {
              type: "array",

              items: {
                type: "object",

                properties: {
                  title: {
                    type: "string",
                  },

                  owner: {
                    type: ["string", "null"],
                  },

                  dueDate: {
                    type: ["string", "null"],
                  },

                  priority: {
                    type: "string",
                    enum: ["LOW", "MEDIUM", "HIGH"],
                  },

                  sourceEvidence: {
                    type: "string",
                  },
                },

                required: [
                  "title",
                  "owner",
                  "dueDate",
                  "priority",
                  "sourceEvidence",
                ],
              },
            },
          },

          required: ["summary", "actionItems"],
        },
      },
    });

    if (!response.text?.trim()) {
      throw new ServiceError(
        502,
        "AI returned an empty response."
      );
    }

    return response.text;
  } catch (error) {
    if (error instanceof ServiceError) {
      throw error;
    }

    const status = Number(
      (error as { status?: number })?.status
    );

    console.error(
      "Gemini request failed. Status:",
      Number.isFinite(status) ? status : "unknown"
    );

    if (status === 429) {
      throw new ServiceError(
        429,
        "AI request limit reached. Please try again later."
      );
    }

    if ([400, 401, 403, 404].includes(status)) {
      throw new ServiceError(
        503,
        "AI service configuration or model unavailable."
      );
    }

    throw new ServiceError(
      502,
      "AI service is temporarily unavailable."
    );
  }
}

export class GeminiService {
  constructor(
    private readonly provider: AIProvider =
      generateWithGemini
  ) {}

  async analyse(input: AnalyseNotesInput) {
    const rawResponse = await this.provider(input);

    let parsed: unknown;

    try {
      parsed = JSON.parse(rawResponse);
    } catch {
      throw new ServiceError(
        502,
        "AI returned invalid JSON."
      );
    }

    const validation =
      aiExtractionSchema.safeParse(parsed);

    if (!validation.success) {
      throw new ServiceError(
        502,
        "AI returned an invalid extraction structure."
      );
    }

    const result = verifyExtraction(
      input.rawText,
      validation.data
    );

    return {
      ...result,
      referenceDate: input.referenceDate,
      reviewRequired: true,
    };
  }
}
