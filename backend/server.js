import 'dotenv/config';
import { getEnv } from './src/config/env.js';
import { connectDatabase, disconnectDatabase } from './src/config/database.js';
import { createApp } from './src/app.js';

let server;

async function start() {
  const env = getEnv();
  await connectDatabase(env.mongoUri);

  server = createApp(env).listen(env.port, () => {
    console.log(`ScholarSetu API listening on port ${env.port}`);
  });
}

async function shutdown(signal) {
  console.log(`${signal} received; shutting down.`);
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  await disconnectDatabase();
  process.exit(0);
}

process.once('SIGINT', () => shutdown('SIGINT').catch((error) => {
  console.error('Shutdown failed:', error);
  process.exit(1);
}));
process.once('SIGTERM', () => shutdown('SIGTERM').catch((error) => {
  console.error('Shutdown failed:', error);
  process.exit(1);
}));

start().catch((error) => {
  console.error('API startup failed:', error);
  process.exitCode = 1;
});
