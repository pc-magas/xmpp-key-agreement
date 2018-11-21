const {client, xml, jid} = require('@xmpp/client')
const {} = require('electron');

var clientInstance=null;

console.log('xmpp.js loaded')

const initXmpp= function(xmpp){
  xmpp.on('error', err => {
    dialog.showErrorBox('Internal Error',err.toString())
  })

  xmpp.on('offline', () => {
    console.log('🛈', 'offline')
  })

  xmpp.on('online', async address => {
    dialog.showMessageBox({'type':'info','message':"Online as:"+address.toString()})
  })

  xmpp.on('stanza', stanza => {
    console.log('⮈', stanza.toString())
    xmpp.stop()
  })

  xmpp.start()
}


const splitJId=function(jid){
  if(jid.match(/^[\w.?]+@\w+.\w+$/)){
      return jid.split(/@/)
  } else {
    throw new Error("You have not provided correct jabber id");
  }
}


module.exports.xmppCli=function(ipcMain,dialog){

  console.log("Cli called")

  ipcMain.on('login',(event,params)=>{
    console.log("Ipc Called",params);

    if(!clientInstance){

      console.log("Client Works");

      let domain='';
      let username='';

      try{

          [username,domain]=splitJid(params.username)
          clientInstance=new Client({
            'domain': domain,
            'username':username,
            'password':params.password,
          })
          initXmpp(clientInstance)
      } catch(e) {
        dialog.showErrorBox('Internal Error',e.message)
      }

    }

  });

}
