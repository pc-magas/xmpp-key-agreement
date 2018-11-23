const {client, xml, jid} = require('@xmpp/client')

var clientInstance=null;

console.log('xmpp.js loaded')

const initXmpp= function(xmpp,dialogsHelper){

  xmpp.on('error', err => {
    console.error("Error occured",err.toString())
    dialogsHelper.errorDialog('Internal Error',err.toString())
  })

  xmpp.on('offline', () => {
    console.log('🛈', 'offline')
  })

  xmpp.on('online', async address => {
    // dialog.showMessageBox(mainWindow,{
    //   'type':'info',
    //   'message':"Online as:"+address.toString(),
    //   'buttons': ["OK"]
    // })
    dialogsHelper.messageDialog('Connection Sucess',"Online as:"+address.toString())
  })

  xmpp.on('stanza', stanza => {
    console.log('⮈', stanza.toString())
    xmpp.stop()
  })

  process.on('unhandledRejection', function (reason, p) {
    console.error('Possibly Unhandled Rejection at: Promise ', p, ' reason: ', reason)
  })

  xmpp.start().catch(e =>{
    console.error(e.message)
  });
}

module.exports.xmppCli=function(mainWindow,ipcMain,dialogsHelper){


  ipcMain.on('login',(event,params)=>{

    let jidVal=jid(params.username);
    params.server="xmpp://"+params.server
    console.log(jidVal.getLocal(),jidVal.getDomain(),params.server)

    if(!clientInstance){
      console.log("Client Works");
      try{
          clientInstance=new client({
            'service':params.server,
            'domain': jidVal.getDomain(),
            'username':jidVal.getLocal(),
            'password':params.password,
          })
          initXmpp(clientInstance,dialogsHelper)
      } catch(e) {
        console.error('Internal Error',e.message)
        console.error(e.stack)
        clientInstance=null;
      }
    }

  });

}
