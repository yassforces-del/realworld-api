import { z } from 'zod';

// ==========================================
// VALIDATION SCHEMAS (Zod v4 - Strict Mode)
// ==========================================

export const createNotificationSchema = z.object({
  body: z.object({
    notification: z.object({
      userId: z.string().min(1, { message: 'Recipient userId is required' }),
      triggerId: z.string().min(1, { message: 'Actor triggerId is required' }),
      type: z.enum(['FOLLOW', 'LIKE', 'COMMENT'], { 
       message: 'Invalid notification type. Must be FOLLOW, LIKE, or COMMENT' 
      }),
      message: z.string().min(1, { message: 'Notification message cannot be empty' }),
    }).strict(),
  }),
});


export const getNotificationsQuerySchema = z.object({
  query: z.object({
    limit: z.coerce.number().int().positive().default(20),
    offset: z.coerce.number().int().nonnegative().default(0),
  }).strict(),
});

// ==========================================
// INFERRED DTO TYPES (For Controllers & Services)
// ==========================================

export type CreateNotificationDto = z.infer<typeof createNotificationSchema>['body']['notification'];
export type GetNotificationsQueryDto = z.infer<typeof getNotificationsQuerySchema>['query'];
