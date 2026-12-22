// src/infrastructure/prisma/prisma-error.handler.ts
import { Prisma } from '@prisma/client';
import { AppError } from '../../domain/errors/app.error';

/**
 * Custom error class for structured Prisma error handling.
 * Inherits from AppError so the global error middleware automatically catches it.
 */
export class CustomPrismaError extends AppError {
  constructor(
    message: string,
    public readonly code: string,
    public readonly resource: string,
    statusCode: number,
    public readonly meta?: Record<string, unknown>,
    cause?: unknown
  ) {
    // Pass everything up to AppError. The 3rd parameter (details) is set to undefined 
    // because Prisma provides context via the specialized 'meta' object instead.
    super(message, statusCode, undefined, cause);
    this.name = 'CustomPrismaError';
  }
}

/**
 * Centralized Prisma error handler.
 * Maps known Prisma database errors into standardized CustomPrismaError instances.
 */
export function handlePrismaError(error: unknown, entityName: string): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const metaObj = error.meta;

    switch (error.code) {
      case 'P2002': {
        const modelName = typeof metaObj?.modelName === 'string' ? metaObj.modelName : entityName;
        const rawTarget = metaObj?.target;
        const target = Array.isArray(rawTarget) ? rawTarget.join(', ') : 'field';
        throw new CustomPrismaError(
          `${modelName} with this (${target}) already exists`,
          error.code,
          entityName,
          409, // 409 Conflict for unique constraint violations
          metaObj,
          error
        );
      }

      case 'P2025': {
        const modelName = typeof metaObj?.modelName === 'string' ? metaObj.modelName : entityName;
        throw new CustomPrismaError(
          `${modelName} not found`,
          error.code,
          entityName,
          404, // 404 Not Found when a record does not exist in the database
          metaObj,
          error
        );
      }

      case 'P2003': {
        const fieldName = typeof metaObj?.field_name === 'string' ? metaObj.field_name : '';
        const cleanField = fieldName
          .replace(/(Id_fkey|_fkey|Id|id)$/, '')
          .replace(/^[A-Za-z]+_/, '')
          .trim();

        if (cleanField) {
          const relatedEntity = cleanField.charAt(0).toUpperCase() + cleanField.slice(1);
          throw new CustomPrismaError(
            `${relatedEntity} not found`,
            error.code,
            entityName,
            404, // 404 Not Found because the relational foreign target is missing
            metaObj,
            error
          );
        }

        throw new CustomPrismaError(
          `Foreign key constraint failed on ${entityName}`,
          error.code,
          entityName,
          400, // 400 Bad Request for generic relational integrity violations
          metaObj,
          error
        );
      }

      default:
        throw new CustomPrismaError(
          `Database error (${error.code}) on ${entityName}`,
          error.code,
          entityName,
          500, // 500 Internal Server Error fallback for unhandled operational codes
          metaObj,
          error
        );
    }
  }

  // Rethrow standard JS / other Prisma errors (validation, connection timeout)
  if (error instanceof Error) {
    throw error;
  }

  // Fallback for non-standard thrown objects
  throw new Error(`Unknown error on resource ${entityName}`);
}
