import mongoose from 'mongoose';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';

async function bootstrap() {
  if (env.mongoUri) {
    try {
      await connectDatabase();
    } catch (error) {
      console.error('Database startup connection failed:', error.message);
      process.exit(1);
    }
  } else {
    console.warn('MONGO_URI not set; starting API shell without database connection.');
  }

  const app = createApp();
  const server = app.listen(env.port, env.host, () => {
    console.log(
      `Ujala Care CRM API listening on http://${env.host}:${env.port}`
    );
  });

  // Prevent premature socket closure under Vite/reverse-proxy connection reuse
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;

  server.on('error', (error) => {
    console.error('Server startup error:', error.message);
    process.exit(1);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received; shutting down API server...`);
    server.close(async () => {
      await mongoose.disconnect().catch(() => {});
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled promise rejection:', reason);
  });
}

bootstrap();
