const Test = require('tap');
const { xorBuffers, xoredBuffersAreZero } = require('../src/keygen_helpers');

Test.test('xorBuffers', (t) => { 
  const buffers = [
    Buffer.from([ parseInt('000000000', 2), parseInt('11111111', 2) ]),
    Buffer.from([ parseInt('11111111', 2), parseInt('000000000', 2) ]),
  ];
  const expected = Buffer.from([ parseInt('11111111', 2), parseInt('11111111', 2), 0 ]);
  xorBuffers(buffers, ( finbalBuffer ) => {
    console.log("Final:", finbalBuffer.toString('hex'), expected.toString('hex'));
    t.equal(finbalBuffer.toString('hex'), expected.toString('hex'));
    t.end();
  });
});

Test.test('xoredBuddersAreZero', (t) => {
  const buffers = [
    Buffer.from([ parseInt('000000000', 2), parseInt('11111111', 2) ]),
    Buffer.from([ parseInt('000000000', 2), parseInt('11111111', 2) ]),
  ];
  xoredBuffersAreZero(buffers, (value) => {
    if(value) t.ok('XORing buffers result 0');
    else t.notOk('XORing buffers DOES NOT result 0');
    t.end();
  });
});