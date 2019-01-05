const { xml, jid } = require('@xmpp/client');

/**
 * Logic For Sending messages in to a chatroom
 * @param {Object} participant Object for the participant information in the Chatroom
 * @param {Object} dh
 * @param {String} chatroomJid The chatroom address
 * @param {Function} sendMessageCallback The callback for sending messages
 */
const createKeyMessage = (participant, dh, chatroomJid, sendMessageCallback) => {
  const chatroom = jid(chatroomJid).bare().toString();
  const message = xml('message', { to: chatroom, from: participant.jid, type: 'groupchat' });
  const extention = xml('x', { xmlns: 'http://pcmagas.tk/gkePlusp#intiator_key' });
  extention.append(xml('p', {}, dh.getPrime().toString('hex')));
  extention.append(xml('g', {}, dh.getGenerator().toString('hex')));
  extention.append(xml('key', { type: 'public' }, participant.pubKey.toString('hex')));  
  extention.append(xml('key', { type: 'signature' }, participant.signatureKey.toString('hex')));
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
    ChatroomWithParticipants.generateCreatorKeys(chatroomName, (creator, index, group) => {
      createKeyMessage(creator, group.dh, chatroomJid, sendMessageCallback);
    });
  };
}

module.exports = GroupKeyAgreement;
