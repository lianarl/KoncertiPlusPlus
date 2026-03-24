#!/usr/bin/env node
import dotenv from 'dotenv';
dotenv.config();

import http from 'node:http';
import app from '../app.js';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

const port = normalizePort(process.env.PORT || '3000'); // Azure pinguje 8080
app.set('port', port);

const server = http.createServer(app);
server.listen(port, () => console.log('HTTP server listening on', port));
server.on('error', onError);

const io = new Server(server, {
  cors: {
    origin: '*', // Omogoči vse origins za dev
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.set('io', io); // naredi io dostopen v app preko app.get('io')

io.on('connection', (socket) => {
  console.log('a user connected:', socket.id);

  const token = socket.handshake.auth.token;

  if (!token) {
    console.log('❌ No JWT token, disconnecting:', socket.id);
    socket.disconnect();
    return;
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = decoded.id; // ✅ Shrani user ID v socket
    socket.username = decoded.username;
    console.log('✅ User authenticated:', decoded.username);
  } catch (error) {
    console.log('❌ Invalid JWT token, disconnecting:', socket.id);
    socket.disconnect();
    return;
  }

  socket.on('joinConcertRoom', (concertId) => {
    socket.join(concertId);
    console.log(`User ${socket.id} joined room for concert ${concertId}`);
  });

  socket.on('joinConcertRoomVip', (concertId) => {
    socket.join(concertId + 'VIP');
    console.log(`User ${socket.id} joined room for concert ${concertId}`);
  });

  socket.on('leaveConcertRoom', (concertId) => {
    socket.leave(concertId);
    console.log(`User ${socket.id} left room for concert ${concertId}`);
  });

  socket.on('leaveConcertRoomVip', (concertId) => {
    socket.leave(concertId + 'VIP');
    console.log(`User ${socket.id} left room for concert ${concertId}`);
  });

  socket.on('disconnect', () => {
    console.log('user disconnected:', socket.id);
  });
});

/* helpers */
function normalizePort(val) {
  const p = Number.parseInt(val, 10);
  if (Number.isNaN(p)) return val;
  if (p >= 0) return p;
  return false;
}

function onError(error) {
  if (error.syscall !== 'listen') throw error;
  const bind = typeof port === 'string' ? 'Pipe ' + port : 'Port ' + port;
  if (error.code === 'EACCES') {
    console.error(bind + ' requires elevated privileges');
    process.exit(1);
  }
  if (error.code === 'EADDRINUSE') {
    console.error(bind + ' is already in use');
    process.exit(1);
  }
  throw error;
}
