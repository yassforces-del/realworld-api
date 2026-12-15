import { z } from 'zod';

// ==========================================
// ARTICLE VALIDATION SCHEMAS (Zod v4 - Strict Mode)
// ==========================================

export const createArticleSchema = z.object({
  body: z.object({
    article: z.object({
      title: z.string().min(1, 'Title is required'),
      description: z.string().min(1, 'Description is required'),
      body: z.string().min(1, 'Body is required'),
      tagList: z.array(z.string()).optional(),
    }).strict(), // Rejects any extra/unknown fields
  }),
});

export const updateArticleSchema = z.object({
  body: z.object({
    article: z.object({
      title: z.string().min(1).optional(),
      description: z.string().min(1).optional(),
      body: z.string().min(1).optional(),
      tagList: z.array(z.string()).optional(),
    }).strict(),
  }),
});

export const listArticlesQuerySchema = z.object({
  query: z.object({
    tag: z.string().min(1).optional(),
    author: z.string().min(1).optional(),
    favorited: z.string().min(1).optional(),
    limit: z.coerce.number().int().positive().default(20),
    offset: z.coerce.number().int().nonnegative().default(0),
  }).strict(),
});

export const feedArticlesQuerySchema = z.object({
  query: z.object({
    limit: z.coerce.number().int().positive().default(20),
    offset: z.coerce.number().int().nonnegative().default(0),
  }).strict(),
});

// ==========================================
// INFERRED DTO TYPES (For Controllers & Services)
// ==========================================

export type CreateArticleDto = z.infer<typeof createArticleSchema>['body']['article'];
export type UpdateArticleDto = z.infer<typeof updateArticleSchema>['body']['article'];
