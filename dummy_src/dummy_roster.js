const { Roster } = require('../src/xmpp_helpers/roster');


const roster= new Roster();

roster.addFriend('hentai', 'harem@example.com', 'harem');
roster.addFriend('hentai', 'tsundere@example.com', 'tsuntsun');
roster.addFriend( null, 'yandere@example.com', 'korosu');

roster.removeFriend('yandere@example.com', (roster, participant)=>{
 console.log(roster, participant);
});