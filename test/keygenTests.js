const Test = require('tap');
const { xorBuffers } = require('../src/keygen_helpers');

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
