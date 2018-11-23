const {client, xml, jid} = require('@xmpp/client')

var clientInstance=null;
var logedin=false;
var connectionInfo=null;

/**
* Check if user is loged in
*/
const isLogedIn=function(){
  return clientInstance!==null && logedin;
};

/**
 * @param {String} url The connection url
 */
const sanitizeServerUrl=function(url){
  if(!/^xmpp(s)?:\/\//.test(url)){
    url="xmpp://"+url;
  }

  return url;
};

/**
* Bootstrap xmpp client
* @param {Object} xmpp The xmpp client
* @param {Object} ipcMain The interpocess communicator
* @param {Object} dialogsHelper The helper to create the dialogs
*/
const initXmpp = function(xmpp, ipcMain, dialogsHelper){

  xmpp.on('error', err => {
    console.error("Error occured",err.toString())
    dialogsHelper.errorDialog('Internal Error',err.toString())
  });

  xmpp.on('offline', () => {
    console.log('🛈', 'offline');
  });

  xmpp.on('online', async address => {
    logedin = true;
    dialogsHelper.messageDialog('Connection Sucess', "Online as:"+address.toString() )
  });

  xmpp.on('stanza', stanza => {
    console.log('⮈', stanza.toString())
    xmpp.stop();
  });

  xmpp.start().catch( e => {
    // clientInstance=null;
    console.error("RRRR");
    console.error(e.message);
  });
};

module.exports.xmppCli = function (mainWindow, ipcMain, dialogsHelper) {


  ipcMain.on('login', ( event, params )=> {

    const jidVal = jid(params.username);
    const serverUrl = sanitizeServerUrl(params.server);

    if (!clientInstance){
      try {
          connectionInfo = {
            'service' : serverUrl,
            'domain' : jidVal.getDomain(),
            'username' : jidVal.getLocal(),
            'password': params.password,
          };
          clientInstance = new client(connectionInfo);
          initXmpp( clientInstance, ipcMain, dialogsHelper);
      } catch (e) {

        console.error('Internal Error', e.message);
        console.error(e.stack);
        clientInstance = null;
      }
    }
  });

};
