const _ = require('underscore');
const {createSelfKey, xorBuffers} = require('../keygen_helpers');
const { xml, jid } = require('@xmpp/client');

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
    ChatroomWithParticipants.processCreator(chatroomName, (creator) => {
      const message = xml('message', { to: chatroomJid });
      const extention = xml('x', { xmlns: 'http://pcmagas.tk/gke+p#intiator_key' });
      extention.append(xml('p', {}, creator.encryption.dh.getPrime().toString('hex')));
      extention.append(xml('g', {}, creator.encryption.dh.getGenerator().toString('hex')));
      extention.append(message);
      sendMessageCallback(message);
    });
  };
};

module.exports = GroupKeyAgreement;
