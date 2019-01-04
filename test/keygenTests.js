const Test = require('tap');
const { xorBuffers, createSelfKey } = require('../src/keygen_helpers');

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

// Test.test('testDh', (t) => {
//   const k1 = createSelfKey();
//   const k2 = createSelfKey(k1.dh.getPrime(), k1.dh.getGenerator());

//   const k1Secret = k1.dh.computeSecret(k2.keys);
//   const k2Secret = k2.dh.computeSecret(k1.keys);

//   t.equal(k1Secret.toString('hex'), k2Secret.toString('hex'));
//   t.end();
// });