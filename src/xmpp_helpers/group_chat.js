const { xml, jid } = require('@xmpp/client');
const _ = require('underscore');

function ChatRoomStatus() {
  /**
   * @var {Object}
   */
  const chatrooms={};

  /**
   * Associate chatroom with jids
   * @param {String} chatroom
   * @param {Array} friends
   */
  this.associateChatroomwithFriends = (chatroom, friends) => {
    if(chatrooms[chatroom]){
      chatrooms[chatroom]=_.iniq(_.concat(chatrooms[chatroom],friends));
    } else {
      chatrooms[chatroom]=friends;
    }
  };
};

/**
 * Class that handles the chatroom messages.
 * @param {Function} sendMessageFunction The required function to send the message.
 */
function ChatRoom(sendMessageFunction, serverUrl) {
  const self = this;

  const groupXmlns = 'http://jabber.org/protocol/muc';

  const newUrl = serverUrl.replace(/^xmpp(s)?:\/\//,'').replace(/:\d*$/,'');
  // Common convention on most servers. I sticked to that because of demo.
  const chatroomService = `conference.${newUrl}`;

  if (!sendMessageFunction || typeof sendMessageFunction !== 'function') {
    const error = new Error('Missing Parameters');
    error.code = 'DEPEDENCY_MISSING';
  }

  /**
   * Send the message to create a new Room
   * @param {jid.JID} chatRoomOwner The user to send the message
   */
  self.createRoomSendMessage = (chatRoomOwner) => {
    const chatroomName = 'keyGen' + Date.now();
    const message = xml('presence', { from: chatRoomOwner.toString(), to: `${chatroomName}@${chatroomService}/${chatRoomOwner.getLocal()}` }, xml('x', { xmlns: groupXmlns }));
    sendMessageFunction(message);
  };

  /**
   * @param {xml} stanza The message that Indicates Sucessfull creation or room or not.
   * @param {*} webContents The event emmiter to contact eith the ui.
   */
  self.roomCreationOrErrorHandlingMessage = (stanza, webContents) => {
    console.log("Room Creation Called");
    if (!stanza.is('presence')) return false;
    const extention = stanza.getChild('x');
    if (!extention) return false;
    if (typeof stanza.attrs === 'undefined' || typeof extention.attrs === 'undefined' || typeof extention.attrs.xmlns === 'undefined') return false;
    if (extention.attrs.xmlns !== `${groupXmlns}#user`) return false;

    // Message processing code goes Bellow here.
    if (typeof stanza.attrs.type !== 'undefined' && stanza.attrs.type === 'error') {
      return webContents.send('roomCreationError');
    }

    const message = xml('iq', { to: stanza.attrs.from, from: stanza.attrs.to });
    message.append(xml('query', { xmlns: `${groupXmlns}#user` }, xml('x', { xmlns: 'jabber:x:data', type: 'submit' })));
    sendMessageFunction(message);
  };
}

module.exports = ChatRoom;
