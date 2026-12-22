// src/infrastructure/prisma/prisma-error.handler.spec.ts
import { Prisma } from '@prisma/client';
import { handlePrismaError, CustomPrismaError } from './prisma-error.handler';

describe('Prisma Error Handler - Integral Laboratory Suite 🔬', () => {

  // ========================================================
  // 1. TESTS FOR CODE P2002 (Unique Constraint / Duplicate)
  // ========================================================
  describe('Case P2002 - Unique Constraint', () => {
    it('should format the error with a single target field', () => {
      const fakeError = new Prisma.PrismaClientKnownRequestError('Unique failed', {
        code: 'P2002',
        clientVersion: '5.0.0',
        meta: { target: ['email'] },
      });

      let caughtError: unknown = null;
      try { handlePrismaError(fakeError, 'User'); } catch (err) { caughtError = err; }

      expect(caughtError).toBeInstanceOf(CustomPrismaError);
      if (caughtError instanceof CustomPrismaError) {
        expect(caughtError.message).toBe('User with this (email) already exists');
        expect(caughtError.code).toBe('P2002');
        expect(caughtError.resource).toBe('User');
        expect(caughtError.meta).toEqual({ target: ['email'] });
      }
    });

    it('should use meta.modelName when provided for P2002', () => {
      const fakeError = new Prisma.PrismaClientKnownRequestError('Unique failed', {
        code: 'P2002',
        clientVersion: '5.0.0',
        meta: { modelName: 'Account', target: ['email'] },
      });

      let caughtError: unknown = null;
      try { handlePrismaError(fakeError, 'User'); } catch (err) { caughtError = err; }

      if (caughtError instanceof CustomPrismaError) {
        expect(caughtError.message).toBe('Account with this (email) already exists');
        expect(caughtError.resource).toBe('User');
      }
    });

    it('should merge multiple target fields using a comma', () => {
      const fakeError = new Prisma.PrismaClientKnownRequestError('Unique failed', {
        code: 'P2002',
        clientVersion: '5.0.0',
        meta: { target: ['firstname', 'lastname'] },
      });

      let caughtError: unknown = null;
      try { handlePrismaError(fakeError, 'Profile'); } catch (err) { caughtError = err; }

      if (caughtError instanceof CustomPrismaError) {
        expect(caughtError.message).toBe('Profile with this (firstname, lastname) already exists');
      }
    });

    it('should use "field" as a fallback value if target is missing', () => {
      const fakeError = new Prisma.PrismaClientKnownRequestError('Unique failed', {
        code: 'P2002',
        clientVersion: '5.0.0',
        meta: {}, // No target provided
      });

      let caughtError: unknown = null;
      try { handlePrismaError(fakeError, 'User'); } catch (err) { caughtError = err; }

      if (caughtError instanceof CustomPrismaError) {
        expect(caughtError.message).toBe('User with this (field) already exists');
      }
    });
  });

  // ========================================================
  // 2. TESTS FOR CODE P2025 (Record Not Found - Dynamic)
  // ========================================================
  describe('Case P2025 - Record Not Found', () => {
    it('should detect the model via the modelName property', () => {
      const fakeError = new Prisma.PrismaClientKnownRequestError('Not found', {
        code: 'P2025',
        clientVersion: '5.0.0',
        meta: { modelName: 'Article' },
      });

      let caughtError: unknown = null;
      try { handlePrismaError(fakeError, 'Post'); } catch (err) { caughtError = err; }

      if (caughtError instanceof CustomPrismaError) {
        expect(caughtError.message).toBe('Article not found');
      }
    });

    it('should fall back to the entityName parameter if modelName is missing', () => {
      const fakeError = new Prisma.PrismaClientKnownRequestError('Not found', {
        code: 'P2025',
        clientVersion: '5.0.0',
        meta: {}, 
      });

      let caughtError: unknown = null;
      try { handlePrismaError(fakeError, 'User'); } catch (err) { caughtError = err; }

      if (caughtError instanceof CustomPrismaError) {
        expect(caughtError.message).toBe('User not found');
      }
    });
  });

  // ========================================================
  // 3. TESTS FOR CODE P2003 (Foreign Key Constraint - Dynamic RegEx)
  // ========================================================
  describe('Case P2003 - Foreign Key Constraint', () => {
    it('should dynamically extract and format the entity from field_name', () => {
      const fakeError = new Prisma.PrismaClientKnownRequestError('FK failed', {
        code: 'P2003',
        clientVersion: '5.0.0',
        meta: { field_name: 'articleId_fkey' },
      });

      let caughtError: unknown = null;
      try { handlePrismaError(fakeError, 'Comment'); } catch (err) { caughtError = err; }

      if (caughtError instanceof CustomPrismaError) {
        expect(caughtError.message).toBe('Article not found');
      }
    });

    it('should handle another entity field name cleanly', () => {
      const fakeError = new Prisma.PrismaClientKnownRequestError('FK failed', {
        code: 'P2003',
        clientVersion: '5.0.0',
        meta: { field_name: 'authorId_fkey' },
      });

      let caughtError: unknown = null;
      try { handlePrismaError(fakeError, 'Article'); } catch (err) { caughtError = err; }

      if (caughtError instanceof CustomPrismaError) {
        expect(caughtError.message).toBe('Author not found');
      }
    });

    it('should strip table prefix from PostgreSQL foreign key constraint names (e.g. Article_authorId_fkey)', () => {
      const fakeError = new Prisma.PrismaClientKnownRequestError('FK failed', {
        code: 'P2003',
        clientVersion: '5.0.0',
        meta: { field_name: 'Article_authorId_fkey' },
      });

      let caughtError: unknown = null;
      try { handlePrismaError(fakeError, 'Article'); } catch (err) { caughtError = err; }

      if (caughtError instanceof CustomPrismaError) {
        expect(caughtError.message).toBe('Author not found');
      }
    });
  });

  // ========================================================
  // 4. TESTS FOR DEFAULT FALLBACKS AND OTHER ERROR TYPES
  // ========================================================
  describe('Default Catch-all and Fallback Safeguards', () => {
    it('should map an unknown generic Prisma code (e.g., P9999) to a database error message', () => {
      const fakeError = new Prisma.PrismaClientKnownRequestError('Unknown generic DB failure', {
        code: 'P9999',
        clientVersion: '5.0.0',
      });

      let caughtError: unknown = null;
      try { handlePrismaError(fakeError, 'Product'); } catch (err) { caughtError = err; }

      if (caughtError instanceof CustomPrismaError) {
        expect(caughtError.message).toBe('Database error (P9999) on Product');
        expect(caughtError.code).toBe('P9999');
      }
    });

    it('should rethrow standard native JS errors without altering them', () => {
      const standardError = new Error('Out of memory or native code bug');

      expect(() => handlePrismaError(standardError, 'User')).toThrow('Out of memory or native code bug');
    });

    it('should manufacture a raw fallback error if the intercepted item is not even an Error object', () => {
      const weirdObject = "A loose string thrown into the wild";

      expect(() => handlePrismaError(weirdObject, 'User')).toThrow('Unknown error on resource User');
    });
  });
});
