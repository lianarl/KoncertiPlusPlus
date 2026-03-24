// app.js (ESM)
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Database initialization
import './api/models/db.js';

// Paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Global middleware
app.use(
  cors({
    origin: '*', // kasneje zamenjaš na FE domeno (varno!)
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Cookie'],
  }),
);

// ⚠️ IMPORTANT: Stripe webhooks need raw body BEFORE express.json()
// This must stay in app.js and be applied before JSON parsing
app.use('/api/webhooks/stripe', express.raw({ type: 'application/json' }));

// Now apply JSON parsing for all other routes
app.use((req, res, next) => {
  if (req.originalUrl.includes('/api/webhooks/stripe')) return next();
  return express.json()(req, res, next);
});

app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// !!!!!!!! ODKOMENTIRAS CE HOCES STATIC FILE IZ PUBLICA NA SERVER SIDU
// Static files (uploads, public assets)
//app.use(express.static(path.join(__dirname, 'public')));

// mapa za slike
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Za angular static pages
app.use(express.static(path.join(__dirname, 'angular', 'build', 'browser')));

// Routes
import apiRouter from './api/routes/api.js';
app.use('/api', apiRouter); // vse API rute gredo skozi en vhod

// health check
app.get('/health/alive', (req, res) => res.json({ ok: true, time: new Date() }));

// Swagger Documentation
import swaggerJsDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const swaggerDocument = swaggerJsDoc({
  definition: {
    openapi: '3.1.1',
    info: {
      title: 'Koncerti.net API',
      version: '1.0.0',
      description: 'REST API za spletno aplikacijo Koncerti.net',
    },
    servers: [
      { url: 'http://127.0.0.1:3000/api', description: 'DEV' },
      { url: 'https://koncerti.live/api', description: 'PROD' },
    ],
    components: {
      schemas: {
        SuccessMessage: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true,
            },
            message: {
              type: 'string',
              description: 'Success message',
              example: 'Operation completed successfully',
            },
          },
          required: ['success', 'message'],
        },
        ErrorMessage: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false,
            },
            message: {
              type: 'string',
              description: 'Description of the error',
              example: 'Error processing the request',
            },
          },
          required: ['success', 'message'],
        },
      },
      securitySchemes: {
        jwt: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Vnesi samo token (brez "Bearer ")',
        },
      },
    },
  },
  apis: ['./api/models/*.js', './api/controllers/*.js', './api/routes/*.js'],
});

// JSON output
app.get('/api/swagger.json', (req, res) => res.status(200).json(swaggerDocument));

// UI output
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Angular SPA fallback route, vse ostale zahteve grejo sem, ce ze prej ne padejo na api side
app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, 'angular', 'build', 'browser', 'index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);

  const statusCode = err.status || 500;
  const message = err.message || 'Napaka strežnika.';

  res.status(statusCode).json({
    success: false,
    message: message,
  });
});

export default app;
