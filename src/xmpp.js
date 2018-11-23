const { client, jid } = require('@xmpp/client');

let clientInstance = null;
let logedin = false;
let connectionInfo = null;
// Connection tries
let connectionCounter = 10;

/**
* Check if user is loged in
*/
const isLogedIn = function () {
  return clientInstance !== null && logedin;
};

/**
 * @param {String} url The connection url
 */
const sanitizeServerUrl = function (url) {
  if (!/^xmpp(s)?:\/\//.test(url)) {
    url = 'xmpp://' + url;
  }

  return url;
};

/**
 * Object of regular expressions
 * That match various library generated errors
 */
const errorRegex = {
  DNS_NOT_FOUND: /^getaddrinfo ENOTFOUND/,
  AUTH_FAILED: /^not-authorized/,
};

const destructClient = (xmpp, completeDestruction) => {
  xmpp.stop();
  if(completeDestruction) {
    connectionInfo = {};
    clientInstance = null;
    logedin = false;
    connectionCounter = 10;
  }
};

/**
* Bootstrap xmpp client
* @param {Object} xmpp The xmpp client
* @param {Object} ipcMain The interpocess communicator
* @param {Object} dialogsHelper The helper to create the dialogs
*/
const initXmpp = (xmpp, ipcMain, dialogsHelper, mainWindow) => {
  xmpp.on('error', (err) => {
    console.error('Error occured', err.message, Object.getPrototypeOf(err));

    if (errorRegex.DNS_NOT_FOUND.test(err.message)) {
      dialogsHelper.errorDialog('Connection Error', `The provided server ${connectionInfo.service} does not exist.`);
      mainWindow.webContents.send('disconnected', false, 'server');
      destructClient(xmpp);
    } else if (errorRegex.AUTH_FAILED.test(err.message)) {
      dialogsHelper.errorDialog('Authentication Error', 'The provided username and password are not valid');
      mainWindow.webContents.send('disconnected', false, 'credentials');
      destructClient(xmpp);
    }
  });

  xmpp.on('offline', () => {
    mainWindow.webContents.send('disconnected');
    console.log('🛈', 'offline');
  });

  xmpp.on('online', async (address) => {
    logedin = true;
    connectionCounter = 10;
    dialogsHelper.messageDialog('Connection Sucess', 'Online as:' + address.toString());
  });

  xmpp.on('stanza', (stanza) => {
    console.log('⮈', stanza.toString());
    destructClient(xmpp, true);
  });

  xmpp.on('reconnecting', () => {
    console.log('reconnecting');
  });

  xmpp.reconnect.on('reconnecting', () => {
    if (connectionCounter === 0) {
      dialogsHelper.errorDialog('Connection Error', `Failed to connect into ${connectionInfo.service}.`);
      destructClient();
    }
    connectionCounter -= 1;
  });

  xmpp.start().catch((e) => {
    console.error('Debug error', e.message);
  });
};

/**
 * Main xmpp connection constructor and handler
 * @param mainWindow {Object} The main window
 * @param ipcMain {Object} A way to send events to the ui
 * @param dialogsHelper {Object} Helper to proviude common ways to handle dialogs
 */
module.exports.xmppCli = (mainWindow, ipcMain, dialogsHelper) => {
  ipcMain.on('login', (event, params) => {
    const jidVal = jid(params.username);
    const serverUrl = sanitizeServerUrl(params.server);

    if (!clientInstance) {
      try {
        connectionInfo = {
            service: serverUrl,
            domain: jidVal.getDomain(),
            username: jidVal.getLocal(),
            password: params.password,
          };
        clientInstance = new client(connectionInfo);
        initXmpp(clientInstance, ipcMain, dialogsHelper, mainWindow);
      } catch (e) {
        console.error('Internal Error', e.message);
        console.error(e.stack);
        clientInstance = null;
      }
    }
  });
};
