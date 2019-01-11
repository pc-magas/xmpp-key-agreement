const keypair = require('keypair');
const crypto = require('crypto');

const pair = keypair();
console.log(pair.public, pair.private);

// Create Transmitted Signature
const sign = crypto.createSign('RSA-SHA256');
sign.update('abcdef');  // data from your file would go here
const sig = sign.sign(pair.private, 'hex');
console.log(sig);

// Verifying Signature
const verify = crypto.createVerify('RSA-SHA256');
verify.write('abcdef');
verify.end();
console.log(verify.verify(pair.public, sig,'hex'));