'use strict';
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const path = require('path');

const app = express();
const DIST = path.join(__dirname, 'dist');
const BACKEND_URL = process.env.BACKEND_URL || 'http://backend:4000';

// Proxy all /api requests to the backend container
app.use(
  '/api',
  createProxyMiddleware({
    target: BACKEND_URL,
    changeOrigin: true,
    on: {
      error(err, _req, res) {
        res.status(502).json({ error: 'gateway_error' });
      },
    },
  })
);

// Service worker — never cache
app.get('/sw.js', (req, res) => {
  res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.set('Pragma', 'no-cache');
  res.sendFile(path.join(DIST, 'sw.js'));
});

// Hashed /assets — cache forever
app.use(
  '/assets',
  express.static(path.join(DIST, 'assets'), { maxAge: '1y', immutable: true })
);

// Everything else (index.html, favicon, etc.)
app.use(express.static(DIST));

// SPA fallback for client-side routing
app.get('*', (_req, res) => res.sendFile(path.join(DIST, 'index.html')));

app.listen(3000, () =>
  console.log(`serving :3000  proxy /api → ${BACKEND_URL}`)
);
