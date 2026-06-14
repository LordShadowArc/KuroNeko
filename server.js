const http = require('http');
const { Server } = require('socket.io');

const { createApp } = require('./src/server/app');
const { createConfig } = require('./src/server/config');
const { registerSocketHandlers } = require('./src/server/socket');

const config = createConfig();
const app = createApp(config);
const server = http.createServer(app);

if (config.isProduction && config.allowedOrigins.length === 0) {
  console.warn('[KuroNeko] Production CORS allowlist boş. PUBLIC_URL veya CORS_ORIGINS tanımla.');
}

const io = new Server(server, {
  cors: {
    origin(origin, callback) {
      if (config.isAllowedOrigin(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error(`Origin izinli değil: ${origin}`));
    },
    methods: ['GET', 'POST']
  },
  allowRequest(req, callback) {
    callback(null, config.isAllowedOrigin(req.headers.origin));
  },
  transports: ['websocket', 'polling'],
  maxHttpBufferSize: config.maxSocketPayloadBytes
});

registerSocketHandlers(io, config);

server.listen(config.port, () => {
  console.log(`[KuroNeko] Sunucu ${config.port} portunda aktif.`);

  if (config.allowedOrigins.length > 0) {
    console.log(`[KuroNeko] İzinli origin listesi: ${config.allowedOrigins.join(', ')}`);
  }
});
