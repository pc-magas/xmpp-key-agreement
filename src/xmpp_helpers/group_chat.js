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
    if (chatrooms[chatroom]) {
      chatrooms[chatroom] = _.iniq(_.concat(chatrooms[chatroom], friends));
    } else {
      chatrooms[chatroom] = friends;
    }
  };

  /**
   * @param {String} chatroom
   */
  this.deleteChatRoom = (chatroom) => {
    if(chatrooms[chatroom]) delete chatrooms[chatroom];
  };

  /**
   * @param {String} chatroom
   */
  this.getChatroomFriends = (chatroom) => {
    return chatrooms[chatroom];
  };
};

/**
 * Class that handles the chatroom messages.
 * @param {Function} sendMessageFunction The required function to send the message.
 * @param {String} serverUrl The url of the server.
 */
function ChatRoom(sendMessageFunction, serverUrl) {
  const self = this;

  const groupXmlns = 'http://jabber.org/protocol/muc';

  const newUrl = serverUrl.replace(/^xmpp(s)?:\/\//, '').replace(/:\d*$/, '');
  // Common convention on most servers. I sticked to that because of demo.
  const chatroomService = `conference.${newUrl}`;

  if (!sendMessageFunction || typeof sendMessageFunction !== 'function') {
    const error = new Error('Missing Parameters');
    error.code = 'DEPEDENCY_MISSING';
  }

  const ChatroomWithParticipants = new ChatRoomStatus();

  const generateChatroomFromJid = (chatroomjid) => {
    return jid(chatroomjid).getLocal();
  };

  /**
   * @param {String} chatroom 
   */
  const inviteFriendsToChatroom = (chatroom) => {
    const friends = ChatroomWithParticipants.getChatroomFriends(chatroom);
    _.forEach(friends, (friend) => {
      const invitation = xml( 'message', { to: friend }, xml('x', { xmlns: 'jabber:x:conference', jid: `${chatroom}@${newUrl}` }));
      sendMessageFunction(invitation);
    });
  };

  /**
   * Send the message to create a new Room
   * @param {jid.JID} chatRoomOwner The user to send the message
   */
  self.createRoomSendMessage = (chatRoomOwner, friends) => {
    const chatroomName = 'keygen' + Date.now();
    ChatroomWithParticipants.associateChatroomwithFriends(chatroomName, friends);
    const message = xml('presence', { from: chatRoomOwner.toString(), to: `${chatroomName}@${chatroomService}/${chatRoomOwner.getLocal()}` }, xml('x', { xmlns: groupXmlns }));
    sendMessageFunction(message);
  };

  /**
   * @param {xml} stanza The message that Indicates Sucessfull creation or room or not.
   * @param {*} webContents The event emmiter to contact eith the ui.
   */
  self.roomCreationOrErrorHandlingMessage = (stanza, webContents) => {
    if (!stanza.is('presence')) return false;

    const extention = stanza.getChild('x');
    if (!extention) return false;
    if (typeof stanza.attrs === 'undefined' || typeof extention.attrs === 'undefined' || typeof extention.attrs.xmlns === 'undefined') return false;
    if (extention.attrs.xmlns !== `${groupXmlns}#user`) return false;

    const chatroomName = generateChatroomFromJid(stanza.attrs.from);

    // Message processing code goes Bellow here.
    if (typeof stanza.attrs.type !== 'undefined' && stanza.attrs.type === 'error') {
      ChatroomWithParticipants.deleteChatRoom(chatroomName);
      return webContents.send('roomCreationError');
    }

    const message = xml('iq', { to: stanza.attrs.from, from: stanza.attrs.to });
    message.append(xml('query', { xmlns: `${groupXmlns}#owner` }, xml('x', { xmlns: 'jabber:x:data', type: 'submit' })));
    sendMessageFunction(message);
    webContents.send('roomCreation');
    inviteFriendsToChatroom(chatroomName, stanza.attrs.from);
  };

  /**
   * Hanbdle and respond to XEP-0249 Invitations for group Chat
   * @param {xml} stanza
   * @param {*} webContents
   * @param {Roster} roster
   */
  self.handleInvitation = (stanza, webContents, roster) => {
    if (!stanza.is('message')) return false;
    const extention = stanza.getChild('x');
    if (!extention || typeof extention.attrs === 'undefined' || typeof extention.attrs.xmlns === 'undefined' || extention.attrs.xmlns !== 'jabber:x:conference' ) return false;

    if(!extention.attrs.jid) {
     return webContents.send('joinRoomError','NO_ROOM');
    } else {
      roster.findFriendInRoster(stanza.attrs.from, null, () => {
        const message = xml('iq', { to:extention.attrs.jid, type:'get' }, xml('query', { xmlns: 'http://jabber.org/protocol/disco#info' }) );
        sendMessageFunction(message);
      });
    }
  };

  self.iqDiscoHandling = (stanza, webContents) => {

  };
}

module.exports = ChatRoom;
