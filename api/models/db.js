if (process.env.NODE_ENV !== 'production') {
  await import('dotenv/config');
}

import mongoose from 'mongoose';

let dbURI = process.env.MONGODB_LOCAL_URI || 'mongodb://127.0.0.1:27017/koncerti'; // default vrednost je za lokalno bazo 21017 lahko das tudi .env in sicer MONGODB_LOCAL_URI

if (process.env.NODE_ENV === 'production') {
  dbURI = process.env.MONGODB_ATLAS_URI;
} else if (process.env.NODE_ENV === 'docker') {
  dbURI =
    process.env.MONGODB_DOCKER_URI ||
    'mongodb://admin:password@mongodb:27017/koncerti?authSource=admin'; // notr gre se geslo tm med admin: in @
}

// naredi pool povezav za boljso zmogljivost tista fora s predavanj glej skripto poglavje 7 cist na koncu
const options = {
  maxPoolSize: 20,
  minPoolSize: 5,
  socketTimeoutMS: 45000,
  serverSelectionTimeoutMS: 5000,
  family: 4,
};

mongoose.connect(dbURI, options);

// asynhrono da preveri ce se je vzpostavil pool
mongoose.connection.on('connected', async () => {
  console.log(`Mongoose connected to ${dbURI.replace(/:.+?@/, ':*****@')}.`);

  // Ping baze šele, ko db obstaja
  try {
    await mongoose.connection.db.admin().ping();
    console.log('Ping uspešen, pool dela!');
  } catch (err) {
    console.error('Ping ni uspel:', err);
  }
});

// error pri povezavi
mongoose.connection.on('error', (err) => {
  console.error(`Mongoose connection error: ${err}`);
});

// odjava iz baze
mongoose.connection.on('disconnected', () => {
  console.log('Mongoose disconnected');
});

// Graceful shutdown
const gracefulShutdown = async (msg, callback) => {
  try {
    await mongoose.connection.close();
    console.log(`Mongoose disconnected through ${msg}`);
    callback();
  } catch (err) {
    console.error(`Error during graceful shutdown: ${err}`);
    callback();
  }
};

// nodemon restart
process.once('SIGUSR2', () => {
  gracefulShutdown('nodemon restart', () => {
    process.kill(process.pid, 'SIGUSR2');
  });
});

// ob izklopu aplikacije
process.on('SIGINT', () => {
  gracefulShutdown('app termination', () => {
    process.exit(0);
  });
});

// produkcijski izklop aplikacije
process.on('SIGTERM', () => {
  gracefulShutdown('cloud-based app shutdown', () => {
    process.exit(0);
  });
});

// Vse sheme modelov
import './users.js';
import './artists.js';
import './concerts.js';
import './tickets.js';
import './messages.js';
import './contacts.js';
import './blueprint.js';
import './analytics.js';
import './order.js';

console.log('All Mongoose schemas loaded');
