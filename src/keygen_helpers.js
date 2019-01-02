/**
 * GKE+P Group Key Areeement Impementation
 */

const _ = require('underscore');
const fill = require('lodash.fill');
const crypto = require('crypto');

/**
 * If an array is not defined generates a new array with predefined values
 * @param {Array} array The array whether will be checks if is full or not
 * @param {Integer} size The size of the array
 * @param {Integer} value The value to fill
 */
const initArrayWithValue = (array, size, value) => {
  if (!_.isArray(array) || _.isEmpty(array)) {
    const arrayToReturn = Array(size);
    fill(arrayToReturn, value);
    return arrayToReturn;
  }
  return array;
};

const createBufferfromValue = (buffer, value) => {
  if (_.isEmpty(buffer)) {
    return Buffer.from([value]);
  }
  return Buffer.concat([buffer, Buffer.from([value])]);
};

/**
 * @param {Array[Buffer]} buffers The list of the buffers.
 * @param {Array | null | undefined} bytesReadPerBuffer Used on recursion counts how many chunlks read from buffer.
 * @param {Array | null | undefined} canReadStatus Used On recursion indicates whether can get another byte from the buffer.
 * @param {Function} callback
 */
const xorBuffers = (buffers, callback, bytesReadPerBuffer = null, canReadStatus = null, xoredValue = null) => {
  if (!_.isFunction(callback)) throw new Error('Callback should be a function');
  const buffersListSize = _.size(buffers);
  if (buffersListSize === 0) return; // Do not waste resourses on recursion method calls and loops

  const immutableBytesReadPerBuffer = initArrayWithValue(bytesReadPerBuffer, buffersListSize, 0);
  const immutableCanReadStatus = initArrayWithValue(canReadStatus, buffersListSize, true);

  const value = _.reduce(buffers, (memo, buffer, key) => {
    try {
      if (immutableCanReadStatus[key]) {
        const cursorToRead = immutableBytesReadPerBuffer[key];
        const byte = buffer.readUInt8(cursorToRead);
        const newMemo = memo ^ byte;
        immutableBytesReadPerBuffer[key] = cursorToRead + 1;
        return newMemo;
      }
    } catch (e) {
      immutableCanReadStatus[key] = false;
      return memo;
    }
  }, 0);

  // Place the value in the buffer
  const immutableXoredValue = createBufferfromValue(xoredValue, value);

  const callCallback = _.every(immutableCanReadStatus, booleanValue => booleanValue === false);
  // Either the recursion or the callback is called in async in order to reduce the stack and call the method.
  if (callCallback) {
    return process.nextTick(() => callback(immutableXoredValue));
  }
  // Call recursion
  return process.nextTick(() => xorBuffers(buffers, callback, immutableBytesReadPerBuffer, immutableCanReadStatus, immutableXoredValue));
};


/**
 * Convert a Hex String into a binary blod of data
 * @param {Data} string
 * @returns {Buffer}
 */
const hexStringToBinaryBuffer = (string) => {
  const subStrings = Array.from(string);
  let previous = null;
  const bytes = [];
  _.each(subStrings, (val) => {
    if (previous === null) { // Converting every 2 chars as binary data
      previous = val;
    } else {
      const value = parseInt(`0x${previous}${val}`, 16);
      bytes.push(value);
      previous = null;
    }
  });

  return Buffer.from(bytes);
};

/**
 * Generate the keys and the diffie hellman key agreement object.
 * @param {Integer} p The prime for Diffie Hellman Key Generation
 * @param {Integer} g The generator for Diffie Hellman Key Exchange
 */
const createSelfKey = (p, g) => {
  let returnVal = null;
  console.log("Prime and generator", typeof p, typeof g);
  if (p && g) {
    returnVal = { dh: crypto.createDiffieHellman(p, g) };
  } else {
    returnVal = { dh: crypto.createDiffieHellman(2048) };
  }
  returnVal.keys = returnVal.dh.generateKeys();
  return returnVal;
};

module.exports.createSelfKey = createSelfKey;
module.exports.xorBuffers = xorBuffers;
module.exports.hexStringToBinaryBuffer = hexStringToBinaryBuffer;
