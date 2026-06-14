class RoomStore {
  constructor() {
    this.messageOwners = new Map();
  }

  rememberMessage(message) {
    this.messageOwners.set(message.msgId, {
      roomId: message.roomId,
      senderId: message.senderId,
      userId: message.userId || null
    });
  }

  getMessageOwner(msgId) {
    return this.messageOwners.get(msgId);
  }

  forgetMessage(msgId) {
    this.messageOwners.delete(msgId);
  }

  canMutateMessage({ msgId, roomId, socketId, userId = null }) {
    const owner = this.getMessageOwner(msgId);

    if (!owner || owner.roomId !== roomId) {
      return false;
    }

    if (owner.userId && userId) {
      return owner.userId === userId;
    }

    return owner.senderId === socketId;
  }
}

module.exports = {
  RoomStore
};
