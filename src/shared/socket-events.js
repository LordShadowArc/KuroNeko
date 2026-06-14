(function exposeSocketEvents(root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
    return;
  }

  root.KURO_SOCKET_EVENTS = factory();
})(typeof window !== 'undefined' ? window : globalThis, function createSocketEvents() {
  return Object.freeze({
    ROOM_JOIN: 'room:join',
    ROOM_LEAVE: 'room:leave',
    ROOM_SYSTEM: 'room:system',

    MESSAGE_SEND: 'message:send',
    MESSAGE_RECEIVE: 'message:receive',
    MESSAGE_EDIT: 'message:edit',
    MESSAGE_EDITED: 'message:edited',
    MESSAGE_DELETE: 'message:delete',
    MESSAGE_DELETED: 'message:deleted'
  });
});
