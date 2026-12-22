import { z } from "zod";

import {
  dateSchema,
  prioritySchema,
} from "./organiser.schema.js";

export const analyseNotesSchema = z.object({
  rawText: z.string()
    .trim()
    .min(10, "Enter at least 10 characters")
    .max(20000, "Notes cannot exceed 20000 characters"),

  referenceDate: dateSchema,
}).strict();

export const aiActionItemSchema = z.object({
  title: z.string().trim().min(1).max(300),

  owner: z.string().trim().min(1).max(100)
    .nullable(),

  dueDate: dateSchema.nullable(),

  priority: prioritySchema,

  sourceEvidence: z.string()
    .trim()
    .min(1)
    .max(2000),
});

export const aiExtractionSchema = z.object({
  summary: z.string().trim().min(1).max(5000),

  actionItems: z.array(aiActionItemSchema).max(50),
});

export type AnalyseNotesInput =
  z.infer<typeof analyseNotesSchema>;

export type AIExtraction =
  z.infer<typeof aiExtractionSchema>;

export type AIActionItem =
  z.infer<typeof aiActionItemSchema>;
