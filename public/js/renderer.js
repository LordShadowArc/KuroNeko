const socketOptions = {
  reconnection: true,
  reconnectionAttempts: 10,
  timeout: 10000
};

const socket = window.location.protocol === 'file:'
  ? io('http://localhost:3000', socketOptions)
  : io(socketOptions);
const EVENTS = window.KURO_SOCKET_EVENTS;

const loginScreen = document.getElementById('login-screen');
const chatScreen = document.getElementById('chat-screen');
const usernameInput = document.getElementById('username-input');
const roomInput = document.getElementById('room-input');
const startBtn = document.getElementById('start-btn');
const leaveBtn = document.getElementById('leave-btn');
const chatMessages = document.getElementById('chat-messages');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const currentRoomIdSpan = document.getElementById('current-room-id');
const appRoot = document.getElementById('app-root');

const actionSheetOverlay = document.getElementById('action-sheet-overlay');
const actionSheet = document.getElementById('action-sheet');
const sheetEditBtn = document.getElementById('sheet-edit-btn');
const sheetDeleteBtn = document.getElementById('sheet-delete-btn');
const sheetCancelBtn = document.getElementById('sheet-cancel-btn');

const editModal = document.getElementById('edit-modal');
const editMessageInput = document.getElementById('edit-message-input');
const saveEditBtn = document.getElementById('save-edit-btn');
const closeEditModal = document.getElementById('close-edit-modal');

const attachMainBtn = document.getElementById('attach-main-btn');
const attachMenu = document.getElementById('attach-menu');
const optMedia = document.getElementById('opt-media');
const optFile = document.getElementById('opt-file');
const optFolder = document.getElementById('opt-folder');
const optGif = document.getElementById('opt-gif');
const optSticker = document.getElementById('opt-sticker');

const inputMedia = document.getElementById('input-media');
const inputFile = document.getElementById('input-file');
const inputFolder = document.getElementById('input-folder');
const inputStickerSource = document.getElementById('input-sticker-source');

const gifModal = document.getElementById('gif-modal');
const closeGifModal = document.getElementById('close-gif-modal');
const gifSearchInput = document.getElementById('gif-search-input');
const gifSearchBtn = document.getElementById('gif-search-btn');
const gifResults = document.getElementById('gif-results');

const stickerModal = document.getElementById('sticker-modal');
const closeStickerModal = document.getElementById('close-sticker-modal');
const stickerSelectBtn = document.getElementById('sticker-select-btn');
const stickerSendBtn = document.getElementById('sticker-send-btn');
const stickerCanvas = document.getElementById('sticker-canvas');

const exportChatBtn = document.getElementById('export-chat-btn');
const importChatTrigger = document.getElementById('import-chat-trigger');
const importChatInput = document.getElementById('import-chat-input');

const TENOR_API_KEY = 'LIVDSRZULELA';
const userColors = {};

let myUsername = '';
let currentRoomId = '';
let mySocketId = '';
let localChatHistory = [];
let activeTargetMsgId = null;

function normalizeRoomId(roomId) {
  return String(roomId || '').trim().toUpperCase();
}

function createMessageId() {
  return `msg_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
}

function getUserColor(username) {
  if (!userColors[username]) {
    const colors = ['#ff7675', '#74b9ff', '#55efc4', '#fdcb6e', '#a29bfe', '#e84393'];
    userColors[username] = colors[Math.floor(Math.random() * colors.length)];
  }

  return userColors[username];
}

function appendSystemMessage(text) {
  const msgDiv = document.createElement('div');
  msgDiv.className = 'system-msg';
  msgDiv.textContent = text;
  chatMessages.appendChild(msgDiv);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function isMyMessage(data) {
  return data.senderId === mySocketId || (!data.senderId && data.sender === myUsername);
}

function emitWithAck(eventName, payload, onSuccess) {
  socket.timeout(7000).emit(eventName, payload, (error, response) => {
    if (error) {
      appendSystemMessage('Sunucudan yanıt alınamadı. Bağlantını kontrol et.');
      return;
    }

    if (!response?.ok) {
      appendSystemMessage(response?.error || 'İşlem tamamlanamadı.');
      return;
    }

    onSuccess?.(response);
  });
}

window.changeTheme = function changeTheme(themeName) {
  appRoot.className = 'app-container';
  if (themeName !== 'default') {
    appRoot.classList.add(`theme-${themeName}`);
  }
};

messageInput.addEventListener('focus', () => {
  if (window.innerWidth <= 1024) {
    document.body.classList.add('typing-mode');
  }
});

messageInput.addEventListener('blur', () => {
  setTimeout(() => document.body.classList.remove('typing-mode'), 150);
});

attachMainBtn.addEventListener('click', (event) => {
  event.stopPropagation();
  attachMenu.classList.toggle('hidden');
});

document.addEventListener('click', () => {
  attachMenu.classList.add('hidden');
  hideActionSheet();
});

function showActionSheet(msgId) {
  activeTargetMsgId = msgId;
  actionSheetOverlay.classList.remove('hidden');
  actionSheet.classList.remove('hidden');
  actionSheet.classList.add('active');
}

function hideActionSheet() {
  actionSheetOverlay.classList.add('hidden');
  actionSheet.classList.remove('active');
  actionSheet.classList.add('hidden');
}

sheetCancelBtn.addEventListener('click', hideActionSheet);
actionSheetOverlay.addEventListener('click', hideActionSheet);

sheetEditBtn.addEventListener('click', (event) => {
  event.stopPropagation();

  const targetMsgEl = document.getElementById(activeTargetMsgId);
  if (!targetMsgEl) {
    hideActionSheet();
    return;
  }

  const content = targetMsgEl.querySelector('.msg-content');
  if (!content) {
    hideActionSheet();
    return;
  }

  editMessageInput.value = content.textContent;
  hideActionSheet();
  editModal.classList.add('active');
  editMessageInput.focus();
});

saveEditBtn.addEventListener('click', () => {
  const newText = editMessageInput.value.trim();
  if (!newText || !activeTargetMsgId) {
    editModal.classList.remove('active');
    return;
  }

  emitWithAck(EVENTS.MESSAGE_EDIT, {
    msgId: activeTargetMsgId,
    newMessage: newText
  });

  editModal.classList.remove('active');
});

closeEditModal.addEventListener('click', () => editModal.classList.remove('active'));

sheetDeleteBtn.addEventListener('click', (event) => {
  event.stopPropagation();

  if (activeTargetMsgId) {
    emitWithAck(EVENTS.MESSAGE_DELETE, { msgId: activeTargetMsgId });
  }

  hideActionSheet();
});

optMedia.addEventListener('click', () => inputMedia.click());
optFile.addEventListener('click', () => inputFile.click());
optFolder.addEventListener('click', () => inputFolder.click());
optGif.addEventListener('click', () => {
  gifModal.classList.add('active');
  loadTrendingGifs();
});
closeGifModal.addEventListener('click', () => gifModal.classList.remove('active'));
optSticker.addEventListener('click', () => stickerModal.classList.add('active'));
closeStickerModal.addEventListener('click', () => {
  stickerModal.classList.remove('active');
  stickerSendBtn.classList.add('hidden');
  stickerCanvas.style.display = 'none';
});

function joinRoomProcess() {
  const username = usernameInput.value.trim();
  const roomId = normalizeRoomId(roomInput.value);

  if (!username || !roomId) {
    appendSystemMessage('Kullanıcı adı ve oda kodu gerekli.');
    return;
  }

  startBtn.disabled = true;

  emitWithAck(EVENTS.ROOM_JOIN, { username, roomId }, (response) => {
    myUsername = response.username;
    currentRoomId = response.roomId;
    mySocketId = response.socketId;
    currentRoomIdSpan.textContent = currentRoomId;

    chatMessages.innerHTML = '';
    localChatHistory = [];
    loginScreen.classList.add('hidden');
    chatScreen.classList.remove('hidden');
    appendSystemMessage(`${currentRoomId} odasına katıldın. Odadaki kişi sayısı: ${response.participantCount}`);
    messageInput.focus();
  });

  setTimeout(() => {
    startBtn.disabled = false;
  }, 800);
}

startBtn.addEventListener('click', joinRoomProcess);
roomInput.addEventListener('keypress', (event) => {
  if (event.key === 'Enter') {
    joinRoomProcess();
  }
});

leaveBtn.addEventListener('click', () => {
  emitWithAck(EVENTS.ROOM_LEAVE, {}, () => {
    currentRoomId = '';
    currentRoomIdSpan.textContent = '...';
    chatScreen.classList.add('hidden');
    loginScreen.classList.remove('hidden');
  });
});

function sendTextMessage() {
  const text = messageInput.value.trim();
  if (!text || !currentRoomId) {
    return;
  }

  emitWithAck(EVENTS.MESSAGE_SEND, {
    msgId: createMessageId(),
    message: text,
    type: 'text'
  });

  messageInput.value = '';
  messageInput.focus();
}

sendBtn.addEventListener('click', sendTextMessage);
messageInput.addEventListener('keypress', (event) => {
  if (event.key === 'Enter') {
    sendTextMessage();
  }
});

function sendFileToServer(file, forcedType = null) {
  if (!file || !currentRoomId) {
    return;
  }

  const reader = new FileReader();
  reader.onload = function onLoad(event) {
    const nameLower = file.name.toLowerCase();
    let fileType = forcedType || 'file';

    if (!forcedType) {
      if ((file.type || '').includes('audio') || nameLower.match(/\.(mp3|wav|ogg|m4a)$/)) {
        fileType = 'audio';
      } else if ((file.type || '').includes('image') || nameLower.endsWith('.gif')) {
        fileType = 'image';
      } else if ((file.type || '').includes('video') || nameLower.match(/\.(mp4|webm)$/)) {
        fileType = 'video';
      }
    }

    emitWithAck(EVENTS.MESSAGE_SEND, {
      msgId: createMessageId(),
      message: event.target.result,
      type: fileType,
      fileName: file.name
    });
  };

  reader.readAsDataURL(file);
}

async function processFolderAndSend(files) {
  if (!files || files.length === 0 || !currentRoomId) {
    return;
  }

  const zip = new JSZip();
  const folderName = files[0].webkitRelativePath.split('/')[0] || 'archive';

  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    if (file.name.startsWith('.')) {
      continue;
    }

    const fileData = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (event) => resolve(event.target.result.split(',')[1]);
      reader.readAsDataURL(file);
    });

    zip.file(file.webkitRelativePath, fileData, { base64: true });
  }

  const base64Content = await zip.generateAsync({ type: 'base64' });
  emitWithAck(EVENTS.MESSAGE_SEND, {
    msgId: createMessageId(),
    message: `data:application/zip;base64,${base64Content}`,
    type: 'folder',
    fileName: `${folderName}.zip`
  });
}

inputMedia.addEventListener('change', (event) => {
  sendFileToServer(event.target.files[0]);
  event.target.value = '';
});

inputFile.addEventListener('change', (event) => {
  sendFileToServer(event.target.files[0], 'file');
  event.target.value = '';
});

inputFolder.addEventListener('change', (event) => {
  processFolderAndSend(event.target.files);
  event.target.value = '';
});

function getStickerHistory() {
  return JSON.parse(localStorage.getItem('kuro_sticker_history') || '[]');
}

function saveToStickerHistory(url) {
  let history = getStickerHistory();
  history = history.filter((item) => item !== url);
  history.unshift(url);
  if (history.length > 6) {
    history.pop();
  }
  localStorage.setItem('kuro_sticker_history', JSON.stringify(history));
}

async function loadTrendingGifs() {
  renderGifsAndHistory([]);
  try {
    const response = await fetch(`https://g.tenor.com/v1/trending?key=${TENOR_API_KEY}&limit=12`);
    const json = await response.json();
    renderGifsAndHistory(json.results);
  } catch (error) {
    appendSystemMessage('GIF listesi alınamadı.');
  }
}

gifSearchBtn.addEventListener('click', searchGifs);
gifSearchInput.addEventListener('keypress', (event) => {
  if (event.key === 'Enter') {
    searchGifs();
  }
});

async function searchGifs() {
  const query = gifSearchInput.value.trim();
  if (!query) {
    return;
  }

  try {
    const response = await fetch(`https://g.tenor.com/v1/search?q=${encodeURIComponent(query)}&key=${TENOR_API_KEY}&limit=12`);
    const json = await response.json();
    renderGifsAndHistory(json.results);
  } catch (error) {
    appendSystemMessage('GIF araması başarısız oldu.');
  }
}

function renderGifsAndHistory(results) {
  gifResults.innerHTML = '';

  getStickerHistory().forEach((url) => {
    const img = document.createElement('img');
    img.src = url;
    img.addEventListener('click', () => sendSticker(url));
    gifResults.appendChild(img);
  });

  if (!results || results.length === 0) {
    return;
  }

  results.forEach((item) => {
    const gifUrl = item.media[0].gif.url;
    const img = document.createElement('img');
    img.src = item.media[0].tinygif.url;
    img.addEventListener('click', () => sendSticker(gifUrl));
    gifResults.appendChild(img);
  });
}

function sendSticker(url) {
  if (!url || !currentRoomId) {
    return;
  }

  saveToStickerHistory(url);
  emitWithAck(EVENTS.MESSAGE_SEND, {
    msgId: createMessageId(),
    message: url,
    type: 'sticker'
  });
  gifModal.classList.remove('active');
}

stickerSelectBtn.addEventListener('click', () => inputStickerSource.click());
inputStickerSource.addEventListener('change', (event) => {
  const file = event.target.files[0];
  if (!file) {
    return;
  }

  const reader = new FileReader();
  reader.onload = function onLoad(loadEvent) {
    const img = new Image();
    img.onload = function onImageLoad() {
      const ctx = stickerCanvas.getContext('2d');
      stickerCanvas.width = 300;
      stickerCanvas.height = 300;
      ctx.clearRect(0, 0, 300, 300);

      let srcX = 0;
      let srcY = 0;
      let srcW = img.width;
      let srcH = img.height;

      if (img.width > img.height) {
        srcX = (img.width - img.height) / 2;
        srcW = img.height;
      } else {
        srcY = (img.height - img.width) / 2;
        srcH = img.width;
      }

      ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, 300, 300);
      stickerCanvas.style.display = 'block';
      stickerSendBtn.classList.remove('hidden');
    };
    img.src = loadEvent.target.result;
  };
  reader.readAsDataURL(file);
});

stickerSendBtn.addEventListener('click', () => {
  const stickerDataUrl = stickerCanvas.toDataURL('image/png');
  sendSticker(stickerDataUrl);
  stickerModal.classList.remove('active');
  stickerSendBtn.classList.add('hidden');
  stickerCanvas.style.display = 'none';
  inputStickerSource.value = '';
});

socket.on('connect', () => {
  mySocketId = socket.id;
});

socket.on('disconnect', () => {
  appendSystemMessage('Sunucu bağlantısı koptu. Yeniden bağlanmayı deniyorum...');
});

socket.on('connect_error', () => {
  if (!currentRoomId) {
    return;
  }
  appendSystemMessage('Sunucuya bağlanılamıyor.');
});

socket.on(EVENTS.MESSAGE_RECEIVE, (data) => {
  if (data.roomId !== currentRoomId) {
    return;
  }

  appendMessage(data, isMyMessage(data) ? 'outgoing' : 'incoming');
});

socket.on(EVENTS.ROOM_SYSTEM, (data) => {
  if (data.roomId !== currentRoomId) {
    return;
  }

  const countSuffix = Number.isInteger(data.participantCount)
    ? ` (${data.participantCount} kişi)`
    : '';
  appendSystemMessage(`${data.message}${countSuffix}`);
});

socket.on(EVENTS.MESSAGE_DELETED, (data) => {
  if (data.roomId !== currentRoomId) {
    return;
  }

  const element = document.getElementById(data.msgId);
  if (!element) {
    return;
  }

  const text = data.senderId === mySocketId ? '🚫 Bu mesajı sildin.' : '🚫 Bu mesaj silindi.';
  element.innerHTML = `<span style="color:#555; font-style:italic;">${text}</span>`;
});

socket.on(EVENTS.MESSAGE_EDITED, (data) => {
  if (data.roomId !== currentRoomId) {
    return;
  }

  const element = document.getElementById(data.msgId);
  if (!element) {
    return;
  }

  const contentSpan = element.querySelector('.msg-content');
  if (contentSpan) {
    contentSpan.textContent = data.newMessage;
  }

  if (!element.querySelector('.edited-tag')) {
    const tag = document.createElement('span');
    tag.className = 'edited-tag';
    tag.textContent = '(düzenlendi)';
    element.appendChild(tag);
  }
});

function appendMessage(data, direction) {
  localChatHistory.push({ data, direction });

  const msgWrapper = document.createElement('div');
  msgWrapper.classList.add('message-wrapper', direction);
  msgWrapper.id = data.msgId;

  const msgDiv = document.createElement('div');
  msgDiv.classList.add('message', direction);

  if (direction === 'incoming') {
    const senderSpan = document.createElement('span');
    senderSpan.classList.add('sender-name');
    senderSpan.textContent = data.sender;
    senderSpan.style.color = getUserColor(data.sender);
    msgDiv.appendChild(senderSpan);
  }

  if (data.type === 'text') {
    const contentSpan = document.createElement('span');
    contentSpan.className = 'msg-content';
    contentSpan.textContent = data.message;
    msgDiv.appendChild(contentSpan);
  } else if (data.type === 'image') {
    const img = document.createElement('img');
    img.src = data.message;
    img.classList.add('message-media');
    img.onload = () => {
      chatMessages.scrollTop = chatMessages.scrollHeight;
    };
    msgDiv.appendChild(img);
  } else if (data.type === 'sticker') {
    const img = document.createElement('img');
    img.src = data.message;
    img.classList.add('message-sticker');
    img.onload = () => {
      chatMessages.scrollTop = chatMessages.scrollHeight;
    };
    msgDiv.appendChild(img);
  } else if (data.type === 'video') {
    const video = document.createElement('video');
    video.src = data.message;
    video.controls = true;
    video.classList.add('message-media');
    msgDiv.appendChild(video);
  } else if (data.type === 'audio') {
    const cardDiv = document.createElement('div');
    cardDiv.classList.add('kuro-audio-card');

    const infoDiv = document.createElement('div');
    infoDiv.innerHTML = `🎵 <span>${data.fileName || 'Ses'}</span>`;

    const audio = document.createElement('audio');
    audio.src = data.message;
    audio.controls = true;

    cardDiv.appendChild(infoDiv);
    cardDiv.appendChild(audio);
    msgDiv.appendChild(cardDiv);
  } else if (data.type === 'file' || data.type === 'folder') {
    const link = document.createElement('a');
    link.href = data.message;
    link.download = data.fileName;
    link.className = 'download-link';
    link.innerHTML = `${data.type === 'folder' ? '📦' : '📄'} ${data.fileName}`;
    msgDiv.appendChild(link);
  }

  msgWrapper.appendChild(msgDiv);

  if (direction === 'outgoing' && data.type === 'text') {
    const menuTrigger = document.createElement('span');
    menuTrigger.className = 'instagram-menu-trigger';
    menuTrigger.innerHTML = '⋮';
    menuTrigger.addEventListener('click', (event) => {
      event.stopPropagation();
      showActionSheet(data.msgId);
    });
    msgWrapper.appendChild(menuTrigger);
  }

  chatMessages.appendChild(msgWrapper);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

exportChatBtn.addEventListener('click', () => {
  if (localChatHistory.length === 0) {
    return;
  }

  const blob = new Blob([JSON.stringify(localChatHistory, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `KuroNeko-${currentRoomId}-Yedek.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
});

importChatTrigger.addEventListener('click', () => importChatInput.click());
importChatInput.addEventListener('change', (event) => {
  const file = event.target.files[0];
  if (!file) {
    return;
  }

  const reader = new FileReader();
  reader.onload = function onLoad(loadEvent) {
    try {
      const importedData = JSON.parse(loadEvent.target.result);
      if (!Array.isArray(importedData)) {
        return;
      }

      chatMessages.innerHTML = '';
      localChatHistory = [];
      importedData.forEach((item) => appendMessage(item.data, item.direction));
      importChatInput.value = '';
    } catch (error) {
      appendSystemMessage('Sohbet yedeği okunamadı.');
    }
  };

  reader.readAsText(file);
});
