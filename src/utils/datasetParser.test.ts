import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAndCleanDataset } from './datasetParser';

test('parses headerless UCI tab-separated txt dataset accurately', () => {
  const sampleTxt = [
    'ham\tGo until jurong point, crazy.. Available only in bugis.',
    'spam\tFree entry in 2 a wkly comp to win FA Cup final tkts!',
    'ham\tOk lar... Joking wif u oni...',
    'ham\tOk lar... Joking wif u oni...',
    'spam\t',
    '\tMissing label here',
  ].join('\n');

  const result = parseAndCleanDataset(sampleTxt, 'SMSSpamCollection.txt');
  assert.equal(result.hasHeaderRow, false);
  assert.equal(result.detectedFormat, 'TXT (Tab-Separated)');
  assert.equal(result.metrics.rawRowsParsed, 6);
  assert.equal(result.metrics.missingOrEmptyCount, 2);
  assert.equal(result.metrics.duplicateCount, 1);
  assert.equal(result.metrics.cleanedCount, 3);
  assert.equal(result.metrics.spamCount, 1);
  assert.equal(result.metrics.hamCount, 2);
  assert.equal(result.metrics.spamPercentage, 33.3);
  assert.equal(result.metrics.hamPercentage, 66.7);
});

test('parses Kaggle-style v1,v2 CSV with quoted commas and trailing empty columns', () => {
  const sampleCsv = [
    'v1,v2,,,',
    'ham,"Hello, see you at 4pm in the quad.",,,',
    'spam,"URGENT! Call ""09061701461"" to claim your prize, today!",,,',
    'ham,"Hello, see you at 4pm in the quad.",,,',
    'unknown,"Not a valid class",,,',
  ].join('\n');

  const result = parseAndCleanDataset(sampleCsv, 'spam.csv');
  assert.equal(result.hasHeaderRow, true);
  assert.equal(result.detectedFormat, 'CSV');
  assert.equal(result.metrics.rawRowsParsed, 4);
  assert.equal(result.metrics.invalidLabelCount, 1);
  assert.equal(result.metrics.duplicateCount, 1);
  assert.equal(result.metrics.cleanedCount, 2);
  assert.equal(result.cleanedRows[1].rawMessage, 'URGENT! Call "09061701461" to claim your prize, today!');
});

test('throws a clear validation error when no valid ham/spam rows exist', () => {
  assert.throws(
    () => parseAndCleanDataset('col1,col2\nfoo,bar\nbaz,qux', 'bad.csv'),
    /No valid labelled rows were found/
  );
});
