const { xml, jid } = require('@xmpp/client');

/**
 * Logic For Sending messages in to a chatroom
 * @param {Object} participant Object for the participant information in the Chatroom
 * @param {String} chatroomJid The chatroom address
 * @param {Function} sendMessageCallback The callback for sending messages
 */
const createKeyMessage = (participant, chatroomJid, sendMessageCallback) => {
  const chatroom = jid(chatroomJid).bare().toString();
  const message = xml('message', { to: chatroom, from: participant.jid, type: 'groupchat' });
  const extention = xml('x', { xmlns: 'http://pcmagas.tk/gkePlusp#intiator_key' });
  extention.append(xml('p', {}, participant.encryption.dh.getPrime().toString('hex')));
  extention.append(xml('g', {}, participant.encryption.dh.getGenerator().toString('hex')));
  extention.append(xml('key', { type: 'public' }, participant.encryption.keys.toString('hex')));  
  extention.append(xml('key', { type: 'signature' }, participant.encryption.keys.toString('hex')));
  message.append(xml('body', {}, extention));
  sendMessageCallback(message);
};

/**
 * Handling the message Exchange for group Key agreement
 * @param {Function} sendMessageCallback
 * @param {ChatRoomStatus} ChatroomWithParticipants
 */
function GroupKeyAgreement(sendMessageCallback, ChatroomWithParticipants) {
  const self = this;
  /**
   * Send the Owner participant Keys into the Chatroom
   */
  self.sendSelfKeys = (chatroomJid, chatroomName) => {
    ChatroomWithParticipants.generateCreatorKeys(chatroomName, (creator) => {
      createKeyMessage(creator, chatroomJid, sendMessageCallback);
    });
  };
}

module.exports = GroupKeyAgreement;
