import { z } from "zod";

export const prioritySchema = z.enum([
  "LOW",
  "MEDIUM",
  "HIGH",
]);

export const statusSchema = z.enum([
  "PENDING",
  "IN_PROGRESS",
  "COMPLETED",
]);

export const dateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);

    return !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value;
  }, "Invalid calendar date");

export const actionItemSchema = z.object({
  title: z.string().trim().min(1).max(300),
  owner: z.string().trim().min(1).max(100)
    .nullable().default(null),
  dueDate: dateSchema.nullable().default(null),
  priority: prioritySchema.default("MEDIUM"),
  sourceEvidence: z.string().trim().min(1).max(2000)
    .nullable().default(null),
});

export const createNoteSchema = z.object({
  projectId: z.number().int().positive(),
  title: z.string().trim().min(1).max(150),
  rawText: z.string().trim().min(1).max(20000),
  summary: z.string().trim().min(1).max(5000),
  actionItems: z.array(actionItemSchema).max(50),
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(1).max(100),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1).max(300).optional(),
  owner: z.string().trim().min(1).max(100)
    .nullable().optional(),
  dueDate: dateSchema.nullable().optional(),
  priority: prioritySchema.optional(),
  status: statusSchema.optional(),
}).strict().refine(
  (value) => Object.keys(value).length > 0,
  "At least one field must be provided"
);

export const taskFilterSchema = z.object({
  status: statusSchema.optional(),
  priority: prioritySchema.optional(),
  projectId: z.coerce.number().int().positive().optional(),
});

export type CreateNoteInput = z.infer<typeof createNoteSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type TaskFilters = z.infer<typeof taskFilterSchema>;
