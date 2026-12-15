import { PrismaClient, Prisma } from '@prisma/client';
import logger from '../logging/logger';

// Store the client on the global object so it survives module reloads in
// development (watch mode). The generic lists the log levels emitted as events,
// which is what makes `$on` type-check for 'query', 'error' and 'warn'.
const globalForPrisma = global as {
  prisma?: PrismaClient<Prisma.PrismaClientOptions, 'query' | 'error' | 'warn'>;
};

// Reuse the existing client if there is one, otherwise create it.
// `emit: 'event'` sends each log level to `$on` listeners instead of stdout.
export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: [
      { emit: 'event', level: 'query' },
      { emit: 'event', level: 'error' },
      { emit: 'event', level: 'warn' },
    ],
  });

/* istanbul ignore next */
// SQL query logging is only useful in development and is noisy elsewhere.
if (process.env.NODE_ENV === 'development') {
  prisma.$on('query', (e) => logger.debug(`Prisma Query: ${e.query} (${e.duration}ms)`));
}

// Errors and warnings are always forwarded to the application logger.
prisma.$on('error', (e) => logger.error(`Prisma Error: ${e.message}`));
prisma.$on('warn', (e) => logger.warn(`Prisma Warning: ${e.message}`));

/* istanbul ignore next */
// Cache the client globally outside production to avoid opening a new
// database connection pool on every hot reload.
if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export default prisma;