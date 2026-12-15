import { Request, Response, NextFunction } from 'express';
import { z, ZodObject, ZodError } from 'zod';
import { formatZodErrors } from '../utils/zod-formatter.util';
import logger from '../../../infrastructure/logging/logger';
import { AppError } from '../../../domain/errors/app.error';

// Flexible shape allowing any Zod schema modifier (like .strict(), .optional(), etc.)
type RequestValidationShape = {
    body?: z.ZodTypeAny; // Allows any Zod schema for body validation
    query?: z.ZodTypeAny; // Allows any Zod schema for query validation
    params?: z.ZodTypeAny; // Allows any Zod schema for params validation
};

/**
 * Express middleware factory to validate incoming requests against a given Zod schema.
 * 100% strict TypeScript: Compliant with Express types and ESLint.
 * Delegates the presentation layer to the global error handler via AppError;
 */
export const validate = <T extends ZodObject<RequestValidationShape>>(schema: T) => {
    return async (
        req: Request,
        _res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            // TypeScript automatically infers the exact type of parsed from schema.parseAsync
            const parsed = await schema.parseAsync({
                body: req.body,
                query: req.query,
                params: req.params,
            });

            if ('body' in parsed && parsed.body !== undefined) {
                req.body = parsed.body; // no need for type assertion here since parsed.body is already typed correctly
            }

            if ('query' in parsed && parsed.query !== undefined) {
                req.query = (parsed.query ?? {}) as Request['query']; // {} used to ensure type safety and avoid undefined values
            }

            if ('params' in parsed && parsed.params !== undefined) {
                req.params = (parsed.params ?? {}) as Request['params']; // {} used to ensure type safety and avoid undefined values
            }

            return next(); // Proceed to the next middleware or route handler on success
        } catch (error) {
            if (error instanceof ZodError) {
                const formatted = formatZodErrors(error);

                // Log validation failure before throwing it upstream
                logger.warn('HTTP Request Validation Failed', {
                    path: req.originalUrl, // for better traceability in logs
                    method: req.method, // for better traceability in logs
                    errors: formatted, // formatted validation errors
                });

                // Wrap Zod error into AppError and throw it (handled automatically by express-async-errors)
                throw AppError.badRequest('Validation failed', formatted);
            }

            // Throw any other unexpected error directly
            throw error;
        }
    };
};