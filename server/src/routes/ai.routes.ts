import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import { GeminiService } from
  "../services/gemini.service.js";

import { analyseNotesSchema } from
  "../schemas/ai.schema.js";

export function createAIRouter(
  service = new GeminiService()
) {
  const router = Router();

  const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,

    message: {
      success: false,
      message:
        "Too many AI requests. Please try again shortly.",
    },
  });

  router.post(
    "/analyse",
    aiLimiter,
    async (req, res, next) => {
      try {
        const input =
          analyseNotesSchema.parse(req.body);

        const result = await service.analyse(input);

        res.status(200).json(result);
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
