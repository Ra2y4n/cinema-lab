import { once } from 'node:events';
import { connectCinemaDatabase } from './accounts/database.js';
import { createApp } from './app.js';
import { readRuntimeConfig } from './config.js';

let connection;
let server;

try {
  const config = readRuntimeConfig();
  if (config.mongoUri) {
    try {
      connection = await connectCinemaDatabase(config.mongoUri);
    } catch {
      throw new Error('Could not connect to MongoDB. Check MONGODB_URI and database availability.');
    }
  }
  server = createApp({ config, connection }).listen(config.port, config.host);
  await once(server, 'listening');
  console.log(`Cinema Lab listening on http://${config.host}:${config.port}`);
} catch (error) {
  console.error('Cinema Lab failed to start:', error.message);
  await connection?.close();
  process.exitCode = 1;
}

if (server?.listening) {
  function shutdown() {
    const deadline = setTimeout(() => {
      server.closeAllConnections();
      process.exit(1);
    }, 10_000);
    deadline.unref();
    server.close(async () => {
      try {
        await connection?.close();
      } catch {
        console.error('Cinema Lab could not close its database connection cleanly.');
        process.exitCode = 1;
      }
      clearTimeout(deadline);
    });
  }
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}
