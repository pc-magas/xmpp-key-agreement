const { client, jid, xml } = require('@xmpp/client');

let clientInstance = null;
// Connection tries
let connectionCounter = 10;

// Indicator whether the login logic had been executed
let loginProcessed = false;

// The logedin address
let loginAddress = '';


/**
 * Unitilty for sending a message
 * @param {xml} message
 * @param {Function} errorCallback
 */
const sendMessage = (message, errorCallback) => {
  if(clientInstance){
    clientInstance.send(message).catch((err) => {
      console.error('Send Error', err);
      if (errorCallback) {
        errorCallback(err);
      }
    });  
  }
};

/**
 * Replys to ping action stranza
 * @param {*} strantza
 */
const pongReply = (stanza) => {
  if (stanza.is('ping')) {
    console.log('Pong');
    const message = xml('pong', { to: stanza.attrs.from });
    clientInstance.send(message).catch((error) => {
      console.error('Send Pond error', error);
    });
  }
};

const presenceReply = (stanza) => {
  if (stanza.is('presence')) {
    console.log(stanza);
    const message = xml('presence', { to: stanza.attrs.from });
    sendMessage(message);
  }
}

/**
* Check if user is loged in
*/
const isLogedIn = function () {
  return clientInstance !== null && clientInstance.status === 'online';
};

/**
 * Generate the connect connection string
 * @param {String} url The connection url
 */
const sanitizeServerUrl = function (url) {
  let newUrl = '';
  if (!/^xmpp(s)?:\/\//.test(url)) {
    newUrl = `xmpp://${url}`;
  }
  return newUrl;
};

/**
 * Object of regular expressions
 * That match various library generated errors
 */
const errorRegex = {
  DNS_NOT_FOUND: /^getaddrinfo ENOTFOUND/,
  AUTH_FAILED: /^not-authorized/,
};

/**
 * Shuts down the client and resetes the parameters.
 * @param {*} xmpp
 * @param {Boolean} completeDestruction
 */
const destructClient = (xmpp, completeDestruction) => {
  if (xmpp) {
    sendMessage(xml('presence', { type: 'unavailable' }));
    xmpp.stop();
  }

  if (completeDestruction) {
    clientInstance = null;
    connectionCounter = 10;
    loginProcessed = false;
    loginAddress = '';
  }
};

/**
* Bootstrap xmpp client
* @param {Object} xmpp The xmpp client
* @param {Object} ipcMain The interpocess communicator
* @param {Object} dialogsHelper The helper to create the dialogs
*/
const initXmpp = (xmpp, dialogsHelper, webContents) => {
  xmpp.on('error', (err) => {
    console.error('Error occured', err.message, Object.getPrototypeOf(err));

    if (errorRegex.DNS_NOT_FOUND.test(err.message)) {
      dialogsHelper.errorDialog('Connection Error', `The provided server ${connectionInfo.service} does not exist.`);
      webContents.send('disconnected', false, 'server');
      destructClient(xmpp);
    } else if (errorRegex.AUTH_FAILED.test(err.message)) {
      dialogsHelper.errorDialog('Authentication Error', 'The provided username and password are not valid');
      webContents.send('disconnected', false, 'credentials');
      destructClient(xmpp);
    }
  });

  xmpp.on('offline', () => {
    webContents.send('disconnected', true);
    destructClient(xmpp, true);
  });

  xmpp.on('status', (status) => {
    console.log(status);
  });

  xmpp.on('online', (address) => {
    if (isLogedIn() && !loginProcessed) {
      loginProcessed = true;
      connectionCounter = 10;
      loginAddress = address.toString();
      webContents.send('login_ok', loginAddress);

      sendMessage(xml('presence'), (err) => {
        destructClient(xmpp, true);
      });
    }
  });

  xmpp.on('stanza', (stanza) => {
    console.log('⮈', stanza.toString());
    console.log(stanza.is('iq'));
    // console.log('⮈ Debug:', stanza);
    // pongReply(stanza);
    presenceReply(stanza);
  });

  xmpp.on('reconnecting', () => {
    console.log('reconnecting');
  });

  xmpp.reconnect.on('reconnecting', () => {
    if (connectionCounter === 0) {
      dialogsHelper.errorDialog('Connection Error', `Failed to connect into ${connectionInfo.service}.`);
      webContents.send('disconnected', false, 'server');
      destructClient(xmpp);
    }
    connectionCounter -= 1;
  });

  // We use then and catch for better error handling and for the process to run smoothly
  xmpp.start().then((s) => {
    console.log(s);
  }).catch((e) => {
    console.error('Debug error', e.toString(), e.message);
    console.error(e.stack);
  });
};

/**
 * Main xmpp connection constructor and handler
 * @param mainWindow {Object} The main window
 * @param ipcMain {Object} A way to send events to the ui
 * @param dialogsHelper {Object} Helper to proviude common ways to handle dialogs
 */
module.exports = function XmppCli(mainWindow, ipcMain, dialogsHelper) {
  ipcMain.on('login', (event, params) => {
    if (clientInstance) {
      destructClient(clientInstance);
    }

    const jidVal = jid(params.username);
    const serverUrl = sanitizeServerUrl(params.server);

    const connectionInfo = {
      service: serverUrl,
      domain: jidVal.getDomain(),
      username: jidVal.getLocal(),
      password: params.password,
    };

      // eslint-disable-next-line new-cap
    clientInstance = new client(connectionInfo);
    initXmpp(clientInstance, dialogsHelper, mainWindow.webContents);
  });

  ipcMain.on('isLogedIn', (event) => {
    console.log(clientInstance);
    if (isLogedIn()) {
      event.returnValue = loginAddress;
    } else {
      event.returnValue = false;
    }
  });

  ipcMain.on('logout', (event) => {
    console.log('logout');
    this.disconnect();
  });

  this.disconnect = () => {
    destructClient(clientInstance, true);
  };
};
