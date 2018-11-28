window.$ = window.jQuery = require('../../node_modules/jquery/dist/jquery.min.js');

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
    $("#friendsPage").trigger('page-change');
  });

  
  $("#loginPage").on('page-init', (e,callback) => {
    setTimeout(()=>{
      callback(null);
    }, 1000);
  });

  $("#friendsPage").on('page-init', (e,callback) => {
    callback(null);
  });

  $("*[data-page=\"container\"] *[data-page=\"page\"]").on('page-change', (e, preCallback, postCallback) => {
    const target = e.target;
 
    if(preCallback){
     preCallback(target);
    }

    $("*[data-page=\"container\"] *[data-page=\"page\"]").not(target).attr("data-page-status","destroyed");
    $("*[data-page=\"container\"] *[data-page=\"page\"]").not(target).trigger("page-destroy");

    $("*[data-page=\"spinner\"").show();
    $(target).attr("data-page-status", "loading");

    $(target).trigger('page-init',[function(err){
        if(!err){
         console.log("Shown");

        $(target).removeAttr("data-page-status");
         $("*[data-page=\"spinner\"").hide();
         if(postCallback){
            postCallback(null,target);
         }

        } else {
            console.error("Error Occured during page load:",err);
            if(postCallback){
             postCallback(error,target);
           }
        }
    }]);
  });

  $("*[data-page-options=\"default\"]").trigger('page-change');
});
