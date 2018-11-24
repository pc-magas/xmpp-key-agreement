const { app, BrowserWindow, ipcMain } = require('electron');
const XmppCli = require('./xmpp.js');
const dialogModule = require('./dialogs.js');

const env = process.env.NODE_ENV || 'production';

const xmpp=new XmppCli();

// Generic on development configuration
if (env === 'dev' || env === 'debug') {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = 0;
}

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (require('electron-squirrel-startup')) { // eslint-disable-line global-require
  app.quit();
}

// Keep a global reference of the window object, if you don't, the window will
// be closed automatically when the JavaScript object is garbage collected.
let mainWindow;

const createWindow = () => {
  // Create the browser window.
  mainWindow = new BrowserWindow();

  // and load the index.html of the app.
  mainWindow.loadURL(`file://${__dirname}/ui/index.html`);

  // On development environment window specific code
  if (env === 'dev') {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.maximize();

  mainWindow.on('closed', () => {
    xmpp.disconnect();
    mainWindow = null;
  });

  // eslint-disable-next-line new-cap
  const dialogsHelper = new dialogModule(mainWindow);
  xmpp.init(mainWindow, ipcMain, dialogsHelper);
};

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.on('ready', createWindow);

// Quit when all windows are closed.
app.on('window-all-closed', () => {
  // On OS X it is common for applications and their menu bar
  // to stay active until the user quits explicitly with Cmd + Q
  xmpp.disconnect();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (mainWindow === null) {
    createWindow();
  }
});

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and import them here.
process.on('unhandledRejection', (reason, p) => {
  console.error('Possibly Unhandled Rejection at: Promise ', p, ' reason: ', reason);
});
