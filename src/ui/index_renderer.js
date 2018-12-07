window.$ = window.jQuery = require('../../node_modules/jquery/dist/jquery.min.js');
require('popper.js');
require('bootstrap');

const pager = require('./no_url_pager');
const ipcRenderer = require('electron').ipcRenderer;
const handlebars = require('handlebars');

handlebars.registerHelper('debug', (optionalValue) => {
  console.log('Current Context');
  console.log('====================');
  console.log(this);

  if (optionalValue) {
    console.log('Value');
    console.log('====================');
    console.log(optionalValue);
  }
});

handlebars.registerHelper('removeSpaces', value => value.replace(' ', '').replace('#', '').replace('"', ''));

/**
 * Variables defined here because is used by template callbacks defined oustside document.ready
 */
let rosterTemplateRenderer = null;
let friendRequestTemplate = null;

/**
 * Load a Handlebars template
 * @param {String} id
 */
const loadTemplate = (id) => {
  const source = $(id).html();
  return handlebars.compile(source);
};

/**
 * Load the template for the roster
 */
const loadRosterTemplate = () => loadTemplate('#roster_template');

/**
 * Load the template for the friendRequest
 */
const loadFriendRequestTemplate = () => loadTemplate('#friendRequest');

/**
 * Load the roster
 * @param {Event} event
 * @param {Object} data
 */
const rosterLoader = (event, data) => {
  const renderValues = { roster: data };
  const generatedHtml = rosterTemplateRenderer(renderValues);
  $('#roster').html(generatedHtml);

  // I place it here in order to make sure that roster has been rendered first
  ipcRenderer.on('friensStatus', (e, jid, status) => {
    $(`.participant[data-jid="${jid}"`).attr('data-status', status);
  });
};

const emptyFriendRequests = (jid) => {
  $(`*[data-friend-request-jid="${jid}"]`).remove();
  if ($('#friendRequests').children().length === 0) {
    $("#friendRequestsWrapper").hide()
  }
};

/**
 * Functionality when a friend request happened
 * @param {Event} event
 * @param {String} jid
 */
const friendRequestLoader = (event, jid) => {
  const renderValues = { jid };
  const generatedHtml = friendRequestTemplate(renderValues);
  $('#friendRequests').append(generatedHtml);
  $('#friendRequestsWrapper').show();

  $('button[data-accept-friend]').off('click').on('click', function (e) {
    const participant = $(this).attr('data-accept-friend');
    ipcRenderer.send('acceptFriend', participant);
    $(this).focusout();
    emptyFriendRequests(participant);
  });

  $('button[data-reject-friend]').off('click').on('click', function (e) {
    const participant = $(this).attr('data-reject-friend');
    ipcRenderer.send('rejectFriend', participant);
    $(this).focusout();
    emptyFriendRequests(participant);
  });
};

/**
 * Code provided when we need to empty the friends page
 */
const deInitFriendsPage = () => {
  $('#friendRequestsWrapper').hide();
  $('#friendRequests').empty();
  $('#roster').empty();
};

$(document).ready(() => {
  $('#loginForm').on('submit', function (e) {
    e.preventDefault();

    // https://stackoverflow.com/a/29000408/4706711
    const data = $(this).serializeArray().reduce((a, x) => { a[x.name] = x.value; return a; }, {});
    ipcRenderer.send('login', data);

    ipcRenderer.once('disconnected', (em, status, reason) => {
      if (status) {
        $('*[data-page-options="default"]').trigger('page-change');
      }
      console.log('Disconnected', status, reason);
    });
  });

  // Code that is executed when login is sucessfull
  ipcRenderer.on('login_ok', (e, address) => {
    $('#logedinXmppUserName').text(address);
    $('#friendsPage').trigger('page-change');
  });

  $('#logout').on('click', (e) => {
    e.preventDefault();
    ipcRenderer.send('logout');
  });

  // Page definitions
  $('#loginPage').on('page-init', (e, callback) => {
    deInitFriendsPage();

    setTimeout(() => {
      // On Cosecutive logins and logouts Remove unwanted html
      callback(null);
    }, 1000);
  });

  $('#friendsPage').on('page-init', (e, callback) => {
    // Bootstrap Roster Listeners
    if (!rosterTemplateRenderer) {
      rosterTemplateRenderer = loadRosterTemplate();
    }

    if (!friendRequestTemplate) {
      friendRequestTemplate = loadFriendRequestTemplate();
    }
    ipcRenderer.on('roster', rosterLoader);
    ipcRenderer.on('friendRequest', friendRequestLoader);

    callback(null);
  });


  pager();

  // Sync ZONE
  const address = ipcRenderer.sendSync('isLogedIn');
  if (address) {
    $('#logedinXmppUserName').text(address);
    $('#friendsPage').trigger('page-change');
  } else {
    $('*[data-page-options="default"]').trigger('page-change');
  }
});
