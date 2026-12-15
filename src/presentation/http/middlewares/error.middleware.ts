import { Request, Response, NextFunction } from 'express';
import { AppError } from '../../../domain/errors/app.error';
import  logger from '../../../infrastructure/logging/logger';

export const errorMiddleware = (
  err: Error,
  _req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Production Safeguard: If response headers are already sent, delegate to Express default handler
  // This prevents the application from crashing with an ERR_HTTP_HEADERS_SENT error
  if (res.headersSent) {
    next(err); // Delegate to Express default error handler
    return;
  }

  // Case 1: Known operational/business error (AppError)
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        errors: {
          body: [err.message],
          // Conditionally add the details property only if it is defined
          ...(err.details !== undefined && { details: err.details }),
        },
      });
      return;
  }

  // Case 2: Unexpected bug / Unhandled system exception (500)
  logger.error('UNHANDLED ERROR:', err);

  res.status(500).json({
    errors: {
      body: ['Internal Server Error'],
    },
  });
};

