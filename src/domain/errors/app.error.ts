// src/domain/errors/app.error.ts

/**
 * Core Application Error class extending the native JavaScript Error model.
 * Centralizes HTTP status codes, validation payloads, and diagnostic error chaining.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly details?: unknown;
  public readonly cause?: unknown; // explicitly typed as unknown to allow any type of error cause

  constructor(message: string, statusCode: number = 500, details?: unknown, cause?: unknown) {
    // Pass the message and standard ES2022 diagnostic options block down to the native constructor
    super(message, { cause }); // Explicitly pass the cause to the native Error constructor for proper chaining

    // 1. Restore the prototype chain immediately (vital for handling inheritance properly down the line)
    Object.setPrototypeOf(this, new.target.prototype);

    // 2. Safely bind structural application values to the object instance
    this.name = 'AppError';
    this.statusCode = statusCode; // Explicitly typed as number to ensure consistent HTTP status code representation
    this.details = details; // Explicit assignment ensures the property is bound directly to the instance shape
    this.cause = cause; // Explicit assignment ensures the property is bound directly to the instance shape

    // 3. Clean up the stack trace by removing the constructor call (Node.js specific, safe check)
    if (typeof Error.captureStackTrace === 'function') { // Node.js specific check to ensure captureStackTrace is available
      Error.captureStackTrace(this, new.target.prototype.constructor);
    }
  }

  /**
   * Creates a 400 Bad Request operational error.
   */
  static badRequest(message: string, details?: unknown, cause?: unknown): AppError {
    return new AppError(message, 400, details, cause);
  }

  /**
   * Creates a 401 Unauthorized operational error.
   */
  static unauthorized(message: string = 'Unauthorized', details?: unknown, cause?: unknown): AppError {
    return new AppError(message, 401, details, cause);
  }

  /**
   * Creates a 403 Forbidden operational error.
   */
  static forbidden(message: string = 'Forbidden', details?: unknown, cause?: unknown): AppError {
    return new AppError(message, 403, details, cause);
  }

  /**
   * Creates a 404 Not Found operational error.
   */
  static notFound(message: string = 'Not Found', details?: unknown, cause?: unknown): AppError {
    return new AppError(message, 404, details, cause);
  }

  /**
   * Creates a 409 Conflict operational error (ideal for unique constraints like Prisma P2002).
   */
  static conflict(message: string, details?: unknown, cause?: unknown): AppError {
    return new AppError(message, 409, details, cause);
  }

  /**
   * Creates a 500 Internal Server Error operational error.
   */
  static internal(message: string = 'Internal Server Error', details?: unknown, cause?: unknown): AppError {
    return new AppError(message, 500, details, cause);
  }
}