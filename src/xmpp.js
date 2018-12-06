const { client, jid, xml } = require('@xmpp/client');

let clientInstance = null;
// Connection tries
let connectionCounter = 10;

// Indicator whether the login logic had been executed
let loginProcessed = false;

// The logedin address
let loginAddress = null;

// The list of the friends
const roster = {};

/**
 * @param {String} friend
 * @param {String} resource
 */
const arrayfy = (toBearray, value) => {
  if (toBearray && toBearray.constructor && toBearray.constructor.name === 'Array') {
    return toBearray.concat(value);
  }
  return [value];
};

/**
 * Unitilty for sending a message
 * @param {xml} message
 * @param {Function} errorCallback
 */
const sendMessage = (message, errorCallback) => {
  if (clientInstance) {
    clientInstance.send(message).catch((err) => {
      console.error('Send Error', err.toString());
      if (errorCallback && typeof errorCallback === 'function') {
        errorCallback(err);
      }
    });
  }
};

/**
 * Handle when user sends a presence message
 * @param {*} stanza
 * @returns Boolean in order to retermin whether to proceed or not
 */
const presenceReply = (stanza, webContents) => {
  if (!stanza.is('presence')) return false;

  try {
    const tmpFrom = jid(stanza.attrs.from);
    // const fromResource = tmpFrom.getResource();
    const from = tmpFrom.bare().toString();

    if (loginAddress.bare().equals(from)) return false;

    if (typeof stanza.attrs !== 'undefined'
       && typeof stanza.attrs.type !== 'undefined'
    ) {
      switch (stanza.attrs.type) {
        case 'subscribe':
          webContents.send('friendRequest', stanza.attrs.from);
          break;
        case 'unavailable':
          webContents.send('friensStatus', from, 'offline');
          break;
      }
    } else {
      // Status change
      const status = stanza.getChildText('show');
      if (status) {
        webContents.send('friensStatus', from, status);
      } else {
        webContents.send('friensStatus', from, 'chat');
      }
    }
  } catch (e) {
    console.error('Presence Reply', e.message);
  }

  return true;
};

/**
* Check if user is loged in
*/
const isLogedIn = () => clientInstance !== null && clientInstance.status === 'online';

/**
 * Request to fetch your friends
 */
const rosterRequest = () => {
  try {
    const message = xml('iq', {
      type: 'get',
      from: loginAddress.bare().toString(),
    }, xml('query', { xmlns: 'jabber:iq:roster' }));
    sendMessage(message);
  } catch (e) {
    console.error('Roster Error', e.message);
  }
};

const sendStatusOnline = () => {
  const message = xml('presence',
    xml('show', {}, 'chat'),
  );
  sendMessage(message, err => console.log('error'));
};

/**
 * Fetching roster
 * @param {xml} stanza
 * @param {*} webContents
 */
const handleRoster = (stanza, webContents) => {
  if (!stanza.is('iq')) return;
  if (typeof stanza.attrs === 'undefined' || typeof stanza.attrs.type === 'undefined') return;
  if (stanza.attrs.type !== 'result') return;

  try {
    const query = stanza.getChild('query');
    console.log('Fetching Participants', query.toString());

    if (!query) {
      console.log('Iq not roster');
      return false; // let other methogs handle other types of iq
    }

    if (query.attrs.xmlns === 'jabber:iq:roster') {
      const participants = query.getChildren('item');
      if (participants) {
        participants.forEach((element) => {
          const user = {
            jid: element.attrs.jid,
            name: element.attrs.name,
            resources: [], //Keeping the resources of the existing user
          };
          const group = element.getChildText('group');
          if (group) {
            // @todo Use shorter function for fetching xml test value
            roster[group] = arrayfy(roster[group], user);
            /**
             // eslint-disable-next-line max-len
             * Sometimes when changing clients we may have the user as unsubscribed thus we set it as we are subscribed.
             */
            sendMessage(xml('presence', { to: user.jid, type: 'subscribed' }));
          } else {
            roster['Unsorted Friends'] = arrayfy(roster['Unsorted Friends'], user);
          }
        });

        webContents.send('roster', roster);
        sendStatusOnline();
      }
    } else {
      return false;
    }
  } catch (e) {
    console.error('Roster Error', e.toString());
  }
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
    console.error('Error occured', err.toString());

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
      loginAddress = address;
      webContents.send('login_ok', loginAddress.toString());

      rosterRequest();
    }
  });

  xmpp.on('stanza', (stanza) => {
    const messageString = stanza.toString();
    console.log('⮈', messageString);
    try {
      if (new RegExp('<iq\s*.*>\s*<bind xmlns="urn:ietf:params:xml:ns:xmpp-bind">.*<\/bind><\/iq>').test(messageString)) return;
      if (presenceReply(stanza, webContents) !== false) return;
      // eslint-disable-next-line no-useless-return
      if (handleRoster(stanza, webContents) !== false) return;
    } catch (e) {
      console.error('Stanza Processing', e.toString());
    }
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
      event.returnValue = loginAddress.toString();
    } else {
      event.returnValue = false;
    }
  });

  ipcMain.on('logout', (event) => {
    console.log('logout');
    this.disconnect();
  });

  ipcMain.on('acceptFriend', (event, friend) => {
    console.log('Friend Accepted', friend);
    sendMessage(xml('presence', { to: friend, type: 'subscribed' }));
  });

  ipcMain.on('rejectFriend', (event, friend) => {
    console.log('Friend rejected', friend);
    sendMessage(xml('presence', { to: friend, type: 'unsubscribed' }));
  });

  this.disconnect = () => {
    destructClient(clientInstance, true);
  };
};
