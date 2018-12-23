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
      chatrooms[chatroom]['friends'] = _.uniq(chatrooms[chatroom]['friends'].concat(friends));
    } else {
      chatrooms[chatroom] = {
        friends: friends
      };
    }
  };

  /**
   * @param {String} chatroom
   */
  this.deleteChatRoom = (chatroom) => {
    if(chatrooms[chatroom]) delete chatrooms[chatroom];
  };

  this.setChatroomMeta = (chatroom, key, value) => {
    chatrooms[chatroom]['meta'][key] = value;
  };

  this.getMetaValue = (chatroom, key) => {
    return chatrooms[chatroom]['meta'][key];
  };

  /**
   * @param {String} chatroom
   */
  this.getChatroomFriends = (chatroom) => {
    return chatrooms[chatroom]['friends'];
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

  self.invitationXMLNS= () => {
   return "http://jabber.org/protocol/muc#user"
  } 

  /**
   * @param {String} chatroom 
   */
  const inviteFriendsToChatroom = (chatroom) => {
    const friends = ChatroomWithParticipants.getChatroomFriends(chatroom);
    const invitation = xml('message', { to: `${chatroom}@${chatroomService}` });
    const extention = xml('x', { xmlns: `${groupXmlns}#user` });
    _.forEach(friends, (friend) => {
      extention.append(xml('invite', { to: friend }));
    });
    invitation.append(extention);
    sendMessageFunction(invitation);
  };

  /**
   * Send the message to create a new Room
   * @param {jid.JID} chatRoomOwner The user to send the message
   * @param {Array} friends The friends that will join to this room
   */
  self.createRoomSendMessage = (chatRoomOwner, friends) => {
    const chatroomName = 'keygen' + Date.now();
    ChatroomWithParticipants.associateChatroomwithFriends(chatroomName, friends);
    const message = xml('presence', { from: chatRoomOwner.toString(), to: `${chatroomName}@${chatroomService}/${chatRoomOwner.getLocal()}` }, xml('x', { xmlns: groupXmlns }));
    sendMessageFunction(message);
  };

  /**
   * Logic for joining into a room
   * @param {String} chatRoomFullJid The room to join.
   * @param {String} user The user that joins to the room.
   */
  self.joinToARoom = (chatRoomFullJid, user) => {
    ChatroomWithParticipants.associateChatroomwithFriends(generateChatroomFromJid(chatRoomFullJid), []);
    const nick = jid(user).getLocal();
    const message = xml('presence', { to: `${chatRoomFullJid}/${nick}`, from: user }, xml('x', { xmlns: groupXmlns }));
    sendMessageFunction(message);
  };

  const handleJoin = (stanza, webContents) => {
    console.log("joined");
    webContents.send('joined');
  };

  /**
   * @param {xml} stanza The message that Indicates Sucessfull creation or room or not.
   * @param {*} webContents The event emmiter to contact eith the ui.
   */
  self.roomCreationOrErrorHandlingMessage = (stanza, webContents, logedinUser) => {
    if (!stanza.is('presence')) return false;
    const extention = stanza.getChild('x');
    if (!extention) return false;
    if (typeof stanza.attrs === 'undefined' || typeof extention.attrs === 'undefined' || typeof extention.attrs.xmlns === 'undefined') return false;
    if (extention.attrs.xmlns !== `${groupXmlns}#user`) return false;

    const item = extention.getChild('item');
    if(!item) return false;

    if(typeof item.attrs !== 'undefined' && typeof item.attrs.jid === 'string' && !jid(item.attrs.jid).bare().equals(logedinUser.bare())) {
      return handleJoin(stanza, webContents);
    }

    const chatroomName = generateChatroomFromJid(stanza.attrs.from);

    // Message processing code goes Bellow here.
    if (typeof stanza.attrs.type !== 'undefined' && stanza.attrs.type === 'error') {
      ChatroomWithParticipants.deleteChatRoom(chatroomName);
      return webContents.send('roomCreation', false, chatroomName);
    }

    const message = xml('iq', { to: stanza.attrs.from, from: stanza.attrs.to, type: 'set' });
    message.append(xml('query', { xmlns: `${groupXmlns}#owner` }, xml('x', { xmlns: 'jabber:x:data', type: 'submit' })));
    sendMessageFunction(message);
    webContents.send('roomCreation', true, chatroomName);
    inviteFriendsToChatroom(chatroomName);
  };

  /**
   * Hanbdle and respond to XEP-0249 Invitations for group Chat
   * @param {xml} stanza
   * @param {*} webContents
   * @param {Roster} roster
   */
  self.handleInvitation = (stanza, webContents, roster, loginAddress) => {
    if (!stanza.is('message')) return false;
    
    const extention = stanza.getChild('x');
    if (!extention || typeof extention.attrs === 'undefined' || typeof extention.attrs.xmlns === 'undefined' || extention.attrs.xmlns !== `${groupXmlns}#user` ) return false;
    
    const invitation = extention.getChild('invite');
    if (!invitation || typeof invitation === 'undefined' ) return false;
    
    if (typeof invitation.attrs.from === 'string') {
      roster.findFriendInRoster(invitation.attrs.from, () => {
        self.joinToARoom(stanza.attrs.from, loginAddress.toString());
      });
    }
  };
}

module.exports = ChatRoom;
