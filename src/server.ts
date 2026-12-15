import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './infrastructure/prisma/client';
import logger from './infrastructure/logging/logger';

const startServer = async (): Promise<void> => {
  try {
    // 1. Verify PostgreSQL connection before accepting incoming HTTP traffic
    await prisma.$connect();
    logger.info('Database connected successfully');

    // 2. Initialize the Express application and start listening on the configured port
    const app = createApp();
    const server = app.listen(env.PORT, () => {
      logger.info(`Server is running on port ${env.PORT}`);
    });

    // 3. Handle graceful shutdown on termination signals (e.g., Ctrl+C, Docker/Railway stop)
    const shutdown = (signal: string): void => {
      logger.info(`${signal} received: closing HTTP server`);
      server.close(() => {
        void prisma.$disconnect().then(() => {
          logger.info('Database disconnected. Process terminated.');
          process.exit(0);
        });
      });
    }

    process.on('SIGTERM',() => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error('Failed to start server:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
};

void startServer();
