import http from 'node:http';
import app from './src/app.js';
import env from './src/config/env.js';
import { connectDatabase, disconnectDatabase } from './src/config/db.js';

const server = http.createServer(app);

function listenWithFallback(startPort, maxAttempts = 10) {
  return new Promise((resolve, reject) => {
    const tryPort = (port, attemptsLeft) => {
      const onError = (err) => {
        if (err.code === 'EADDRINUSE' && attemptsLeft > 0) {
          console.warn(`[warn] Port ${port} is already in use. Trying ${port + 1}...`);
          tryPort(port + 1, attemptsLeft - 1);
          return;
        }

        if (err.code === 'EADDRINUSE') {
          reject(
            new Error(
              `Port ${port} is already in use. Free the port or set a different PORT in .env.`
            )
          );
          return;
        }

        reject(err);
      };

      server.once('error', onError);
      server.listen(port, () => {
        server.off('error', onError);
        resolve(port);
      });
    };

    tryPort(startPort, maxAttempts);
  });
}

async function start() {
  try {
    await connectDatabase();

    const port = await listenWithFallback(env.port);

    if (port !== env.port) {
      console.warn(
        `[warn] Configured PORT ${env.port} was busy. Using ${port}. ` +
          `If the frontend expects ${env.port}, free that port or update VITE_API_URL.`
      );
    }

    const dbLabel = env.mongoUri.replace(/\/\/([^@]+@)?/, '//');

    console.log('');
    console.log('  ================================================');
    console.log('          HOTSHOT CAFFEINE - BACKEND API');
    console.log('  ================================================');
    console.log(`  Environment : ${env.nodeEnv}`);
    console.log(`  API         : http://localhost:${port}/api`);
    console.log(`  Health      : http://localhost:${port}/api/health`);
    console.log(`  Database    : ${dbLabel}`);
    console.log('');
  } catch (error) {
    console.error('[error] Failed to start server:', error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\n${signal} received. Shutting down gracefully...`);

  if (!server.listening) {
    await disconnectDatabase();
    process.exit(0);
    return;
  }

  server.close(async () => {
    await disconnectDatabase();
    console.log('Server closed.');
    process.exit(0);
  });

  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  console.error('[error] Unhandled Rejection:', reason);
});
process.on('uncaughtException', (error) => {
  console.error('[error] Uncaught Exception:', error);
  process.exit(1);
});

start();
