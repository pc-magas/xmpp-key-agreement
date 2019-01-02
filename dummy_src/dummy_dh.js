const { createSelfKey } = require('../src/keygen_helpers');

const k1 = createSelfKey();
const k2 = createSelfKey(k1.dh.getPrime(), k1.dh.getGenerator());