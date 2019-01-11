const { xml, jid } = require('@xmpp/client');
const _ = require('underscore');
const et = require('elementtree');
const { ParticipantStatus } = require('./chatroom_info');

/**
 * Logic For Sending messages in to a chatroom
 * @param {Object} participant Object for the participant information in the Chatroom
 * @param {Object} dh
 * @param {String} chatroomJid The chatroom address
 * @param {Function} sendMessageCallback The callback for sending messages
 */
const createKeyMessage = (participant, dh, chatroomJid, sendMessageCallback) => {
  console.log(participant.pubKey, participant.signatureKey);
  const chatroom = jid(chatroomJid).bare().toString();
  const message = xml('message', { to: chatroom, from: participant.jid, type: 'groupchat' });
  const extention = xml('x', { xmlns: 'http://pcmagas.tk/gkePlusp#intiator_key' });
  console.log(dh.getGenerator());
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
    ChatroomWithParticipants.generateCreatorKeys(chatroomName, (creator, group) => {
      createKeyMessage(creator, group.dh, chatroomJid, sendMessageCallback);
    });
  };

  self.onKeyMessageReceival = (stanza, webContents) => {
    console.log('Handle');
    if (!stanza.is('message')) return false;
    if (ChatroomWithParticipants.isSameUserFromUserJid(stanza.attrs.to, stanza.attrs.from)) return false; // Ignore messages send from herself.
    const extention = stanza.getChild('body').getChild('x');
    if (!extention) return false;
    if (!_.isString(extention.attrs.xmlns) || extention.attrs.xmlns !== 'http://pcmagas.tk/gkePlusp#intiator_key') return false;

    // Checking if the message provides p and g
    const chatroomFullJid = jid(stanza.attrs.from);
    const nick = chatroomFullJid.getResource();
    const chatroom = chatroomFullJid.getLocal();

    const p = extention.getChildText('p');
    const g = extention.getChildText('g');

    //Using elementtree because we can parse message better
    const keyFetch = et.parse(extention.toString());

    const pubKey = keyFetch.findtext('key[@type="public"]');
    const signatureKey = keyFetch.findtext('key[@type="signature"]');

    ChatroomWithParticipants.geneRateKeysUponReceival(chatroom, stanza.attrs.to, p, g, (friend, chatroomObj) => {
      if(_.has(chatroomObj,'keyMessageSent') && chatroomObj.keyMessageSent) return;
      createKeyMessage(friend, chatroomObj.dh, chatroomFullJid.bare().toString(), sendMessageCallback);
      chatroomObj.keyMessageSent = true;
    });
    
    ChatroomWithParticipants.setParticipantThaisIsNotAChatroomCreatorItsKeys(chatroom, nick, pubKey, signatureKey);
    // @todo make it smoother by removing this christmas tree of callbacks.
    // I kept it in order to deliver it sooner.
    ChatroomWithParticipants.getParticipantJidByNick(chatroom, nick, (jid) => {
      ChatroomWithParticipants.setParticipantStatus( chatroom, jid, ParticipantStatus.KEYS_DEFINED, () => {
        ChatroomWithParticipants.getPreviousNext(chatroom, jid, (current, previous, next) => {
          console.log(current, previous, next);
        });
      });
    });
  };
}

module.exports = GroupKeyAgreement;
