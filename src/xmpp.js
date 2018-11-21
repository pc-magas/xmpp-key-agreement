const {client, xml, jid} = require('@xmpp/client')
const {ipcMain,dialog} = require('electron');

var clientInstance=null;

const splitJId=function(jid){
  if(jid.match(/^[\w.?]+@\w+.\w+$/)){
      return jid.split(/@/)
  } else {
    throw new Error("You have not provided correct jabber id");
  }
}


ipcMain.on('login',funcion(event,params){
  if(!client){
    let domain='';
    let username='';

    try{
        [username,domain]=splitJid(params.username)
        clientInstance=new Client({
          'domain': domain
          'username':username,
          'password':params.password,
        })
    } catch(e) {
      dialog.showErrorBox('Internal Error',e.message)
    }
  }
});
