window.$ = window.jQuery = require('../../node_modules/jquery/dist/jquery.min.js');
require('popper.js');
require('bootstrap');

const pager=require('./no_url_pager');
const ipcRenderer = require('electron').ipcRenderer;
const handlebars = require('handlebars');

handlebars.registerHelper("debug", (optionalValue) => {
  console.log("Current Context");
  console.log("====================");
  console.log(this);

  if (optionalValue) {
    console.log("Value");
    console.log("====================");
    console.log(optionalValue);
  }
});

handlebars.registerHelper('removeSpaces', (value)=>{
  return value.replace(" ","").replace("#","").replace("\"","");
});

/**
 * Load a Handlebars template
 * @param {String} id 
 */
const loadTemplate= (id) => {
  const source = $(id).html();
  return handlebars.compile(source);
}

/**
 * Load the template for the roster
 */
const loadRosterTemplate = () => {
  return loadTemplate("#roster_template");
}

/**
 * Load the template for the friendRequest
 */
const loadFriendRequestTemplate = () => {
  return loadTemplate("#friendRequest");
}

$(document).ready(() => {

  let rosterTemplateRenderer = null;
  let friendRequestTemplate = null;

  $('#loginForm').on('submit', function (e) {
    e.preventDefault();

    // https://stackoverflow.com/a/29000408/4706711
    const data = $(this).serializeArray().reduce((a, x) => { a[x.name] = x.value; return a; }, {});
    ipcRenderer.send('login', data);

    ipcRenderer.once('disconnected', (em, status, reason) =>  {
      if(status){
        $('*[data-page-options="default"]').trigger('page-change');
      }
      console.log('Disconnected', status, reason);
    });
  });

  // Code that is executed when login is sucessfull
  ipcRenderer.on('login_ok', (e, address) => {
    $("#logedinXmppUserName").text(address);
    $('#friendsPage').trigger('page-change');
  });

  $('#logout').on('click', (e) => {
    e.preventDefault();
    ipcRenderer.send('logout');
  });

  // Page definitions
  $('#loginPage').on('page-init', (e, callback) => {
    setTimeout(() => {
      callback(null);
    }, 1000);
  });

  $('#friendsPage').on('page-init', (e, callback) => {
    
    //Bootstrap Roster Listeners
    if(!rosterTemplateRenderer){
      rosterTemplateRenderer = loadRosterTemplate();
    }

    if(!friendRequestTemplate){
      friendRequestTemplate = loadFriendRequestTemplate();
    }

    ipcRenderer.once('roster', (event, data) => {
      const renderValues = { roster: data };
      const generatedHtml = rosterTemplateRenderer(renderValues);
      $("#roster").html(generatedHtml);

      // I place it here in order to make sure that roster has been rendered first
      ipcRenderer.on('friensStatus', (event, jid, status) => {
        console.log(`.participant[data-jid="${jid}"`, status);
        $(`.participant[data-jid="${jid}"`).attr('data-status', status);
      });

    });

    ipcRenderer.on('friendRequest', (event, jid) => {
      const renderValues = { jid:jid };
      const generatedHtml = friendRequestTemplate(renderValues);
      $("#friendRequests").append(generatedHtml);
      $("#friendRequestsWrapper").show();

      $("button[data-accept-friend]").off('click').on('click', function(e) {
        console.log("Accepted Friend");
        const participant = $(this).attr('data-accept-friend');
        ipcRenderer.send('acceptFriend', participant);
        $(this).focusout();
      });
    
      $("button[data-reject-friend]").off('click').on('click', function(e) {
        console.log("Rejected Friend");
        const participant = $(this).attr('data-reject-friend');
        ipcRenderer.send('rejectFriend', participant);
        $(this).focusout();
      });

    });

    callback(null);
  });

  

  pager();

  //Sync ZONE
  const address = ipcRenderer.sendSync('isLogedIn');
  if(address) {
    $("#logedinXmppUserName").text(address);
    $("#friendsPage").trigger('page-change');
  } else {
    $('*[data-page-options="default"]').trigger('page-change');
  }
});
