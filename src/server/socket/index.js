const EVENTS = require('../../shared/socket-events');
const { RoomStore } = require('./room-store');
const { validateJoinPayload, validateMessagePayload } = require('./validators');

async function getRoomSize(io, roomId) {
  const sockets = await io.in(roomId).fetchSockets();
  return sockets.length;
}

function getSession(socket) {
  return {
    roomId: socket.data.roomId,
    username: socket.data.username,
    userId: socket.data.userId || null
  };
}

function ensureJoined(socket, callback) {
  const session = getSession(socket);

  if (!session.roomId || !session.username) {
    callback?.({ ok: false, error: 'Önce bir odaya katılmalısın.' });
    return null;
  }

  return session;
}

function registerSocketHandlers(io, config, store = new RoomStore()) {
  io.on('connection', (socket) => {
    console.log(`[KuroNeko] Bağlandı: ${socket.id}`);

    socket.on(EVENTS.ROOM_JOIN, async (data = {}, callback) => {
      const payload = validateJoinPayload(data);
      if (!payload.ok) {
        callback?.(payload);
        return;
      }

      const previousRoomId = socket.data.roomId;
      if (previousRoomId && previousRoomId !== payload.roomId) {
        socket.leave(previousRoomId);
        socket.to(previousRoomId).emit(EVENTS.ROOM_SYSTEM, {
          roomId: previousRoomId,
          message: `${socket.data.username} odadan ayrıldı.`
        });
      }

      socket.join(payload.roomId);
      socket.data.roomId = payload.roomId;
      socket.data.username = payload.username;
      socket.data.userId = data.userId || null;

      const participantCount = await getRoomSize(io, payload.roomId);

      callback?.({
        ok: true,
        roomId: payload.roomId,
        username: payload.username,
        socketId: socket.id,
        participantCount
      });

      socket.to(payload.roomId).emit(EVENTS.ROOM_SYSTEM, {
        roomId: payload.roomId,
        participantCount,
        message: `${payload.username} gölgelerin arasından odaya sızdı.`
      });

      console.log(`[KuroNeko] ${payload.username} (${socket.id}) ${payload.roomId} odasına katıldı. Kişi: ${participantCount}`);
    });

    socket.on(EVENTS.ROOM_LEAVE, async (_data, callback) => {
      const session = getSession(socket);

      if (!session.roomId) {
        callback?.({ ok: true });
        return;
      }

      socket.leave(session.roomId);
      socket.data.roomId = null;

      const participantCount = await getRoomSize(io, session.roomId);
      socket.to(session.roomId).emit(EVENTS.ROOM_SYSTEM, {
        roomId: session.roomId,
        participantCount,
        message: `${session.username} odadan ayrıldı.`
      });

      callback?.({ ok: true });
      console.log(`[KuroNeko] ${session.username} (${socket.id}) ${session.roomId} odasından ayrıldı. Kişi: ${participantCount}`);
    });

    socket.on(EVENTS.MESSAGE_SEND, (data = {}, callback) => {
      const session = ensureJoined(socket, callback);
      if (!session) {
        return;
      }

      const payload = validateMessagePayload(data, config.maxSocketPayloadBytes);
      if (!payload.ok) {
        callback?.(payload);
        return;
      }

      const message = {
        roomId: session.roomId,
        msgId: payload.msgId,
        message: payload.message,
        type: payload.type,
        sender: session.username,
        senderId: socket.id,
        userId: session.userId,
        fileName: payload.fileName,
        createdAt: new Date().toISOString()
      };

      store.rememberMessage(message);
      io.to(session.roomId).emit(EVENTS.MESSAGE_RECEIVE, message);
      callback?.({ ok: true, msgId: message.msgId });
    });

    socket.on(EVENTS.MESSAGE_EDIT, (data = {}, callback) => {
      const session = ensureJoined(socket, callback);
      const newMessage = String(data.newMessage || '').trim();

      if (!session) {
        return;
      }

      if (!newMessage || !store.canMutateMessage({
        msgId: data.msgId,
        roomId: session.roomId,
        socketId: socket.id,
        userId: session.userId
      })) {
        callback?.({ ok: false, error: 'Mesaj düzenlenemedi.' });
        return;
      }

      io.to(session.roomId).emit(EVENTS.MESSAGE_EDITED, {
        roomId: session.roomId,
        msgId: data.msgId,
        newMessage,
        senderId: socket.id,
        userId: session.userId,
        editedAt: new Date().toISOString()
      });

      callback?.({ ok: true });
    });

    socket.on(EVENTS.MESSAGE_DELETE, (data = {}, callback) => {
      const session = ensureJoined(socket, callback);

      if (!session) {
        return;
      }

      if (!store.canMutateMessage({
        msgId: data.msgId,
        roomId: session.roomId,
        socketId: socket.id,
        userId: session.userId
      })) {
        callback?.({ ok: false, error: 'Mesaj silinemedi.' });
        return;
      }

      store.forgetMessage(data.msgId);
      io.to(session.roomId).emit(EVENTS.MESSAGE_DELETED, {
        roomId: session.roomId,
        msgId: data.msgId,
        senderId: socket.id,
        userId: session.userId,
        deletedAt: new Date().toISOString()
      });

      callback?.({ ok: true });
    });

    socket.on('disconnect', async () => {
      const session = getSession(socket);

      if (session.roomId && session.username) {
        const participantCount = await getRoomSize(io, session.roomId);
        socket.to(session.roomId).emit(EVENTS.ROOM_SYSTEM, {
          roomId: session.roomId,
          participantCount,
          message: `${session.username} bağlantıyı kapattı.`
        });
      }

      console.log(`[KuroNeko] Bağlantı koptu: ${socket.id}`);
    });
  });
}

module.exports = {
  registerSocketHandlers
};
