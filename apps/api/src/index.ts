import { app } from './app';
import { env } from './config/env';
import { logger } from './config/logger';

const server = app.listen(env.API_PORT, () => {
  logger.info({ port: env.API_PORT }, 'API server started');
});

const shutdown = (signal: NodeJS.Signals) => {
  logger.info({ signal }, 'Shutting down API server');
  server.close((error) => {
    if (error) {
      logger.error({ err: error }, 'Error while closing API server');
      process.exitCode = 1;
    }
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
