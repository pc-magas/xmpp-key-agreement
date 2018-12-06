const _ = require('underscore.js');
const { jid } = require('@xmpp/client');

/* eslint-disable no-param-reassign */

/**
 * A utility Function for concating a value to an uknown indec
 * @param {String} friend
 * @param {String} resource
 */
const arrayfy = (toBearray, value) => {
  if (toBearray && toBearray.constructor && toBearray.constructor.name === 'Array') {
    return toBearray.concat(value);
  }
  return [value];
};

/**
 * Item that will be iside the roster
 * @param {String} jid The participant Id
 */
function RosterItem(jid) {
  const jidObj = jid(jid);
  const jidString = jidObj.bare().toString();
  const resources = [];
  const status = 'offline';

  const self = this;

  if (jidObj.resource()) {
    resources.concat(jidObj.resource());
  }

  /**
   * @returns {String}
   */
  self.getStatus = () => {
    if (_.isEmpty(resources)) {
      return 'offline';
    }
    return status;
  };

  /**
   * Set availability status
   * @param {String} status The status of the participant
   */
  self.setStatus = (status) => {
    // eslint-disable-next-line no-self-assign
    status = status;
  };

  /**
   * Append an addictional Resource
   * @param {String} resource The resource of the participant
   */
  self.appendResource = (resource) => {
    resources.concat(resource);
  };

  /**
   * @returns {String} With the particioants jid
   */
  self.getJid = () => jidString;

  /**
   * Returns true if a participant has jid
   * @param jid {String || jid || RosterItem} The id of the other participant
   * @returns {Boolean}
   */
  self.equals = (jid) => {
    if (jid instanceof RosterItem) {
      return jid.getJid() === jidString;
    } else if (jid instanceof jid) {
      return jid.bare().equals(jidString);
    }
    return jid === jidString;
  };
}

/**
 * A singleton for creating and managing the roster
 */

function Roster() {
  let roster = {};
  const self = this;

  /**
   * @param {String} friend The roster friend.
   * @param {String} group The group that your friend is.
   */
  self.addFriend = (friend, group) => {
    if (!group) group = 'Unsorted Friends';
    roster[group] = arrayfy(roster[group], user);
  };

  /**
   * Search a Friend in the roster and perform an action to the callback.
   *
   * @param {string} friend The jid of the friend
   * @param {Function} callback Callback method that processes the friend
   */
  self.findFriendInRoster = (friend, callback) => {
    _.mapObject(roster, (val, key, obj) => {
      const index = _.indexOf(val);
    });
  };

  /**
   * Remove a friend From the roster.
   * @param {String} friend The friend you want to remove.
   * @param {Function} callback (Optional) Function called when friend has been removed.
   */
  self.removeFriend = (friend, callback) => {
    self.findFriendInRoster(friend, (element, group, i) => {

    });
  };

  /**
   * Empties the roster removin all friends
   * NOTICE: That method does not offers a callback to notify
   * when all friend has been removed.
   */
  self.reset = () => { roster = {}; };

  self.getRoster = () => roster;
}

module.exports.Roster = Roster;
module.exports.RosterItem = RosterItem;
