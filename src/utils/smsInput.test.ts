import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAnalyseAttemptNotice,
  EMPTY_MESSAGE_REMINDER,
  getCharacterCount,
  hasSmsContent,
  MODEL_NOT_CONNECTED_REMINDER,
} from './smsInput';

test('hasSmsContent detects empty or whitespace-only text', () => {
  assert.equal(hasSmsContent(''), false);
  assert.equal(hasSmsContent('   \n\t  '), false);
  assert.equal(hasSmsContent('Urgent: verify your student portal'), true);
});

test('getCharacterCount returns exact string length', () => {
  assert.equal(getCharacterCount(''), 0);
  assert.equal(getCharacterCount('Hello SMS'), 9);
});

test('buildAnalyseAttemptNotice gives honest reminder without fake predictions', () => {
  const emptyNotice = buildAnalyseAttemptNotice('   ');
  assert.equal(emptyNotice.message, EMPTY_MESSAGE_REMINDER);

  const populatedNotice = buildAnalyseAttemptNotice('Click here to claim refund');
  assert.equal(populatedNotice.message, MODEL_NOT_CONNECTED_REMINDER);
});
