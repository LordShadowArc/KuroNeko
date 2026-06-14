const path = require('path');

function splitEnvList(value) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeOrigin(origin) {
  try {
    return new URL(origin).origin;
  } catch (_error) {
    return '';
  }
}

function createAllowedOrigins(env) {
  const origins = [
    ...splitEnvList(env.CORS_ORIGINS),
    env.PUBLIC_URL,
    env.RENDER_EXTERNAL_URL,
    env.RENDER_EXTERNAL_HOSTNAME ? `https://${env.RENDER_EXTERNAL_HOSTNAME}` : ''
  ]
    .map(normalizeOrigin)
    .filter(Boolean);

  return [...new Set(origins)];
}

function createConfig(env = process.env) {
  const isProduction = env.NODE_ENV === 'production';
  const allowedOrigins = createAllowedOrigins(env);

  function isAllowedOrigin(origin) {
    if (!origin || !isProduction) {
      return true;
    }

    return allowedOrigins.includes(normalizeOrigin(origin));
  }

  return {
    env: env.NODE_ENV || 'development',
    isProduction,
    port: env.PORT || 3000,
    allowedOrigins,
    isAllowedOrigin,
    maxSocketPayloadBytes: Number(env.MAX_SOCKET_PAYLOAD_BYTES || 25 * 1024 * 1024),
    rootDir: path.resolve(__dirname, '..', '..'),
    publicDir: path.resolve(__dirname, '..', '..', 'public'),
    sharedDir: path.resolve(__dirname, '..', 'shared'),
    jszipDistDir: path.resolve(__dirname, '..', '..', 'node_modules', 'jszip', 'dist')
  };
}

module.exports = {
  createConfig,
  normalizeOrigin,
  splitEnvList
};
