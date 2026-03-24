import { Router } from 'express';
const apiRouter = Router();

import dbRouter from './db.js';
import authRouter from './auth.js';
import contactRouter from './contacts.js';
import messageRouter from './messages.js';
import artistsRouter from './artists.js';
import blueprintRouter from './blueprint.js';
import usersRouter from './users.js';
import spotifyRouter from './spotify.js';
import uploadsRouter from './uploads.js';
import concertsRouter from './concerts.js';
import analyticsRouter from './analytics.js';
import ticketsRouter from './tickets.js';
import paymentsRouter from './payments.js';
import webhookRouter from './webhooks.js';
import orderRouter from './orders.js';
import blockchainRouter from './blockchain.js';

apiRouter.use('/db', dbRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/contacts', contactRouter);
apiRouter.use('/messages', messageRouter);
apiRouter.use('/artists', artistsRouter);
apiRouter.use('/blueprint', blueprintRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/spotify', spotifyRouter);
apiRouter.use('/uploads', uploadsRouter);
apiRouter.use('/concerts', concertsRouter);
apiRouter.use('/analytics', analyticsRouter);
apiRouter.use('/tickets', ticketsRouter);
apiRouter.use('/payments', paymentsRouter);
apiRouter.use('/webhooks', webhookRouter);
apiRouter.use('/orders', orderRouter);
apiRouter.use('/blockchain', blockchainRouter);

export default apiRouter;
