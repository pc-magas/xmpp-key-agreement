/**
 * GKE+P Group Key Areeement Impementation
 */

const _ = require('underscore');
const fill = require('lodash.fill');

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
  return Buffer.concat(buffer, Buffer.from([value]));
};

/**
 * @param {Array[Buffer]} buffers The list of the buffers.
 * @param {Array | null | undefined} bytesReadPerBuffer Used on recursion counts how many chunlks read from buffer.
 * @param {Array | null | undefined} canReadStatus Used On recursion indicates whether can get another byte from the buffer.
 * @param {Function} callback
 */
const xorBuffers = (buffers, callback, bytesReadPerBuffer = null, canReadStatus = null, xoredValue = null) => {
  if(!_.isFunction(callback)) throw new Error('Callback should be a function');
  const buffersListSize = _.size(buffers);
  if (buffersListSize === 0) return; // Do not waste resourses on recursion method calls and loops

  const immutableBytesReadPerBuffer = initArrayWithValue(bytesReadPerBuffer, buffersListSize, 1);
  const immutableCanReadStatus = initArrayWithValue(canReadStatus, buffersListSize, true);

  const value = _.reduce(buffers, (memo, buffer, key) => {
    try {
      if (immutableCanReadStatus[key]) {
        const cursorToRead = bytesReadPerBuffer[key];
        const newMemo = memo ^ buffer.readUInt32BE(cursorToRead);
        immutableBytesReadPerBuffer[key] = immutableBytesReadPerBuffer[key] + 32;
        return newMemo;
      }
    } catch (e) {
      immutableCanReadStatus[key] = false;
      return memo;
    }
  }, 0);

  // Place the value in the buffer
  const immutableXoredValue = createBufferfromValue(xoredValue, value);

  const callCallback = _.every(immutableCanReadStatus, (booleanValue) => booleanValue === false);
  // Either the recursion or the callback is called in async in order to reduce the stack and call the method.
  if (callCallback) {
    return process.nextTick(() => callback(immutableXoredValue));
  }
  // Call recursion
  return process.nextTick(() => xorBuffers(buffers, callback, immutableBytesReadPerBuffer, immutableCanReadStatus, immutableXoredValue));
};

module.exports.xorBuffers = xorBuffers;
