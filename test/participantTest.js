import test from ava;
import { RosterItem } from './src/xmpp_helpers/roster';

test('createItem', t => {
    const participant = new RosterItem('user@example.com');
    if (participant.getJid() === 'user@example.com') {
        t.pass('A roster Item Has sucessfulle been Created');
    }
    else {
        t.fail('Failed to Create a roster Item');
    }
});