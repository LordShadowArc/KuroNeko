const MESSAGE_TYPES = new Set(['text', 'image', 'video', 'audio', 'file', 'folder', 'sticker']);

function normalizeRoomId(roomId) {
  return String(roomId || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
}

function normalizeUsername(username) {
  return String(username || '').trim().slice(0, 32);
}

function normalizeMessageType(type) {
  return MESSAGE_TYPES.has(type) ? type : 'text';
}

function normalizeFileName(fileName) {
  return String(fileName || '').replace(/[<>:"/\\|?*\u0000-\u001F]/g, '_').slice(0, 180);
}

function createMessageId() {
  return `msg_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
}

function validateJoinPayload(data = {}) {
  const roomId = normalizeRoomId(data.roomId);
  const username = normalizeUsername(data.username);

  if (!roomId || !username) {
    return {
      ok: false,
      error: 'Kullanıcı adı ve oda kodu gerekli.'
    };
  }

  return {
    ok: true,
    roomId,
    username
  };
}

function validateMessagePayload(data = {}, maxSocketPayloadBytes) {
  const message = typeof data.message === 'string' ? data.message : '';

  if (!message) {
    return {
      ok: false,
      error: 'Boş mesaj gönderilemez.'
    };
  }

  const byteLength = Buffer.byteLength(message, 'utf8');
  if (byteLength > maxSocketPayloadBytes) {
    return {
      ok: false,
      error: 'Dosya çok büyük. Büyük dosyalar için upload servisi kullanılmalı.'
    };
  }

  return {
    ok: true,
    msgId: String(data.msgId || createMessageId()).slice(0, 80),
    message,
    type: normalizeMessageType(data.type),
    fileName: normalizeFileName(data.fileName)
  };
}

module.exports = {
  normalizeRoomId,
  normalizeUsername,
  validateJoinPayload,
  validateMessagePayload
};
