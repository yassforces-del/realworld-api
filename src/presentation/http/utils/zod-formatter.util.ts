import { ZodError } from 'zod';
import  logger  from '../../../infrastructure/logging/logger';

/**
 * Transforms Zod validation issues into a clean key-value object { field_name: error_message }.
 */
export const formatZodErrors = (error: ZodError): Record<string, string> => {
  try {
    const errors: Record<string, string> = {};

    error.issues.forEach((issue) => {
      // Clean path to retain only the field name (e.g., 'email' or 'user_email')
      const field = issue.path
        .filter((p) => p !== 'body' && p !== 'query' && p !== 'params')
        .join('_');
      
      const key = field ? `${field}_block` : 'root_block';

      if (!errors[key]) {
        errors[key] = issue.message;
      }
    });

    return errors;
  } catch (err) {
    logger.error('Error processing ZodError', {
      error: err instanceof Error ? err.message : 'Unknown error',
      originalError: error,
    });
    return { global_block: 'Validation failed' };
  }
};
