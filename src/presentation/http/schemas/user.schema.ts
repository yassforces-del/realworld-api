import { z } from 'zod';

// ==========================================
// VALIDATION SCHEMAS (Zod v4 - Strict Mode)
// ==========================================

export const registerSchema = z.object({
  body: z.object({
    user: z.object({
      username: z.string().min(1, { message: 'Username is required' }),
      email: z.email({ message : 'Invalid email format' }),
      password: z.string().min(8, { message: 'Password must be at least 8 characters long' }),
    }).strict(), // Rejects any extra/unknown fields
  }),
});

export const loginSchema = z.object({
  body: z.object({
    user: z.object({
      email: z.email({ message: 'Invalid email format' }),
      password: z.string().min(1, { message: 'Password is required' }),
    }).strict(),
  }),
});

export const updateUserSchema = z.object({
  body: z.object({
    user: z.object({
      email: z.email({ message: 'Invalid email format' }).optional(),
      username: z.string().min(1).optional(),
      password: z.string().min(8, { message: 'Password must be at least 8 characters long' }).optional(),
      bio: z.string().nullish(),
      image: z.url({ message: 'Invalid image URL' }).or(z.literal('')).nullish(),
    }).strict(),
  }),
});



// ==========================================
// INFERRED DTO TYPES (For Controllers & Services)
// ==========================================

export type RegisterUserDto = z.infer<typeof registerSchema>['body']['user'];
export type LoginUserDto = z.infer<typeof loginSchema>['body']['user'];
export type UpdateUserDto = z.infer<typeof updateUserSchema>['body']['user'];
