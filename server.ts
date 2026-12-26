import http from 'http';
import path from 'path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { Server as SocketIOServer } from 'socket.io';
import { corsOptions } from './src/server/config/cors';
import { env } from './src/server/config/env';
import { errorHandler } from './src/server/middlewares/error.middleware';
import { apiLimiter } from './src/server/middlewares/rateLimit.middleware';
import { initRepository } from './src/server/prisma/repository';
import apiRoutes from './src/server/routes';
import { startRoomCleanupJob } from './src/server/services/cleanup.service';
import { registerSocketHandlers } from './src/server/sockets';

async function bootstrap() {
  const storage = await initRepository();

  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    }),
  );
  app.use(cors(corsOptions));
  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));

  app.use('/api', apiLimiter, apiRoutes);
  app.use(errorHandler);

  const httpServer = http.createServer(app);
  const io = new SocketIOServer(httpServer, {
    cors: corsOptions,
    transports: ['websocket', 'polling'],
  });

  const gameManager = registerSocketHandlers(io);
  startRoomCleanupJob(() => gameManager.pruneInactiveInMemorySessions());

  if (!env.isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(env.port, '0.0.0.0', () => {
    console.log(
      `QuizArena Football server listening on http://0.0.0.0:${env.port} (${env.nodeEnv}, storage=${storage.mode})`,
    );
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start QuizArena Football server:', err);
  process.exit(1);
});
