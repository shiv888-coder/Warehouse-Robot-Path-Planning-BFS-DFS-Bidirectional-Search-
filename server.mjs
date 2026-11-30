import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const distDir = path.resolve(__dirname, 'dist');
const indexHtmlPath = path.join(distDir, 'index.html');

const port = Number(process.env.PORT) || 3000;
const host = '0.0.0.0';

const app = express();
app.disable('x-powered-by');

app.get('/healthz', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use(
  express.static(distDir, {
    index: false,
    maxAge: '1d',
  })
);

// React SPA fallback for client-side navigation routes
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    next();
    return;
  }

  if (!fs.existsSync(indexHtmlPath)) {
    res
      .status(503)
      .type('text/plain')
      .send('Build output not found. Run "bun run build" before starting the server.');
    return;
  }

  res.sendFile(indexHtmlPath);
});

const server = app.listen(port, host, () => {
  console.log(
    `Warehouse Robot Path Planning server listening on http://${host}:${port}`
  );
});

const shutdown = (signal) => {
  console.log(`Received ${signal}, shutting down server...`);
  server.close(() => {
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
