const { Roster } = require('../src/xmpp_helpers/roster');

const found=()=>{
    console.log('Found');
}

const notFound= () => {
    console.log('NOT Found');
}

const roster= new Roster();

roster.addFriend('hentai', 'harem@example.com', 'harem');
roster.addFriend('tsundere', 'tsundere@example.com', 'tsuntsun');
roster.addFriend( null, 'yandere@example.com', 'korosu');
roster.addFriend('tsundere', 'tsundere@example.com', 'tsuntsun');

console.log(roster.getRoster());