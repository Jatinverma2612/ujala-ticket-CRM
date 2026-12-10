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
  app.listen(env.port, env.host, () => {
    console.log(`Ujala Care CRM API listening on http://${env.host}:${env.port}`);
  });
}

bootstrap();
