$(document).ready(() => {
  const ipcRenderer = require('electron').ipcRenderer;

  $('#loginForm').on('submit', function (e) {
    e.preventDefault();
    // https://stackoverflow.com/a/29000408/4706711
    const data = $(this).serializeArray().reduce((a, x) => { a[x.name] = x.value; return a; }, {});
    ipcRenderer.send('login', data);
    ipcRenderer.once('disconnected', function(em, status, reason){
      console.log("Disconnected", status, reason);
    });
  });

  ipcRenderer.on('login_ok', (e, address) => {
    console.log(address);
  });
});
