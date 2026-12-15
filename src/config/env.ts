import 'dotenv/config';
import { z } from 'zod';
import logger from '../infrastructure/logging/logger';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().min(1, 'The DATABASE_URL variable is required'),
  JWT_SECRET: z.string().min(32, 'The JWT_SECRET variable is required and should be at least 32 characters long'),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const formattedErrors = z.flattenError(parsedEnv.error);
  logger.error(`❌ Environment variables validation error:\n${JSON.stringify(formattedErrors.fieldErrors, null, 2)}`);
  process.exit(1);
}

export const env = parsedEnv.data;
