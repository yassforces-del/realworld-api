import { z } from 'zod';

// ==========================================
// COMMENT VALIDATION SCHEMAS (Zod v4 - Strict Mode)
// ==========================================

export const createCommentSchema = z.object({
  body: z.object({
    comment: z.object({
      body: z.string().min(1, 'Comment body is required'),
    }).strict(), // Rejects any extra/unknown fields
  }),
});

export const updateCommentSchema = z.object({
  body: z.object({
    comment: z.object({
      body: z.string().min(1, 'Comment body cannot be empty').optional(),
    }).strict(), // Rejects any extra/unknown fields
  }),
});

// ==========================================
// INFERRED DTO TYPES (For Controllers & Services)
// ==========================================

export type CreateCommentDto = z.infer<typeof createCommentSchema>['body']['comment'];
export type UpdateCommentDto = z.infer<typeof updateCommentSchema>['body']['comment'];