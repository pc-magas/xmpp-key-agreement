window.$ = window.jQuery = require('../../node_modules/jquery/dist/jquery.min.js');
const pager=require('./no_url_pager');


$(document).ready(() => {
  const ipcRenderer = require('electron').ipcRenderer;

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
    callback(null);
  });

  pager();

  $('*[data-page-options="default"]').trigger('page-change');
});
