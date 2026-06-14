const { app, BrowserWindow } = require('electron');

// Arka plandaki Node.js sunucumuzu tetikliyoruz
require('./server.js');

function createWindow () {
  const win = new BrowserWindow({
    width: 900,
    height: 700,
    minWidth: 600,
    minHeight: 500,
    title: "Özel Güvenli Sohbet Paneli",
    backgroundColor: '#121212', // Açılışta gözün kamaşmasın diye!
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  // Pencere menüsünü kaldırıyoruz (Daha temiz ve minimalist dursun)
  win.setMenu(null);

  // Arayüzü yerel Socket.IO sunucusu üzerinden yüklüyoruz
  win.loadURL(`http://localhost:${process.env.PORT || 3000}`);
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
