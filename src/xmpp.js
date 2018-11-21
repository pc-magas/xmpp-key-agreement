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


const splitJid=function(jid){
  if(jid.match(/^[\w.?]+@\w+.\w+$/)){
      return jid.split(/@/)
  } else {
    throw new Error("You have not provided correct jabber id");
  }
}


module.exports.xmppCli=function(mainWindow,ipcMain,dialog){


  ipcMain.on('login',(event,params)=>{
    if(!clientInstance){
      console.log("Client Works");
      let domain='';
      let username='';
      try{
          [username,domain]=splitJid(params.username)
          params.server="xmpp://"+params.server
          console.log(username,domain,params.server)
          clientInstance=new client({
            'service': params.server,
            'domain': domain,
            'username':username,
            'password':params.password,
          })
          initXmpp(clientInstance)
      } catch(e) {
        console.error('Internal Error',e.message)
        console.error(e.stack)
        clientInstance=null;
      }
    }

  });

}
