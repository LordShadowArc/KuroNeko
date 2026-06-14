const express = require('express');
const path = require('path');

function createApp(config) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(express.static(config.publicDir));
  app.use('/vendor', express.static(config.jszipDistDir));

  app.get('/shared/socket-events.js', (_req, res) => {
    res.sendFile(path.join(config.sharedDir, 'socket-events.js'));
  });

  app.get('/healthz', (_req, res) => {
    res.status(200).json({
      ok: true,
      service: 'kuroneko-global',
      environment: config.env
    });
  });

  app.get('/', (_req, res) => {
    res.sendFile(path.join(config.publicDir, 'index.html'));
  });

  app.get('*', (_req, res) => {
    res.sendFile(path.join(config.publicDir, 'index.html'));
  });

  return app;
}

module.exports = {
  createApp
};
