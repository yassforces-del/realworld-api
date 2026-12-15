import { z } from 'zod';

export const usernameParamSchema = z.object({
  params: z.object({
    username: z.string().min(1, { message: 'Username is required' }),
  }),
});

export const getFollowersSchema = z.object({
  params: z.object({
    username: z.string().min(1, { message: 'Username is required' }),
  }),
  query: z.object({
    limit: z.coerce.number().int().positive().default(20),
    offset: z.coerce.number().int().nonnegative().default(0),
  }).strict(),
});

export type GetFollowersQueryDto = z.infer<typeof getFollowersSchema>['query'];
