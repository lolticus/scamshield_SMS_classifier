import type {
  ParsedDatasetRow,
  ProcessedDataset,
  SmsLabel,
} from '../types/dataset';
import { summarizeBagOfWords } from './bagOfWords';
import { preprocessSmsText } from './textPreprocessing';

const KNOWN_LABEL_HEADERS = new Set([
  'label',
  'v1',
  'class',
  'category',
  'target',
  'type',
]);

const KNOWN_TEXT_HEADERS = new Set([
  'text',
  'v2',
  'message',
  'sms',
  'content',
  'body',
]);

const PREVIEW_ROW_LIMIT = 8;

function stripUtf8Bom(content: string): string {
  return content.charCodeAt(0) === 0xfeff ? content.slice(1) : content;
}

function normalizeLineEndings(content: string): string {
  return content.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

function detectDelimiter(content: string, fileName: string): ',' | '\t' {
  const lowerName = fileName.toLowerCase();
  const sampleLines = content
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, 5);

  const tabLines = sampleLines.filter((line) => line.includes('\t')).length;
  const commaLines = sampleLines.filter((line) => line.includes(',')).length;

  if (lowerName.endsWith('.tsv') || lowerName.endsWith('.txt')) {
    if (tabLines > 0 || commaLines === 0) {
      return '\t';
    }
    return ',';
  }

  if (commaLines > 0) {
    return ',';
  }
  if (tabLines > 0) {
    return '\t';
  }
  return ',';
}

function parseTabSeparatedRecords(content: string): string[][] {
  const lines = content.split('\n');
  // Ignore a single trailing newline at EOF so it is not counted as an empty row.
  if (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }

  return lines.map((line) => {
    if (line.trim() === '') {
      return [''];
    }
    const tabIndex = line.indexOf('\t');
    if (tabIndex === -1) {
      return [line];
    }
    const col1 = line.slice(0, tabIndex);
    const col2 = line.slice(tabIndex + 1);
    return [col1, col2];
  });
}

function parseCsvRecords(content: string): string[][] {
  const records: string[][] = [];
  let currentRecord: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i += 1) {
    const ch = content[i];

    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < content.length && content[i + 1] === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRecord.push(currentField);
      currentField = '';
    } else if (ch === '\n') {
      currentRecord.push(currentField);
      records.push(currentRecord);
      currentRecord = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRecord.length > 0) {
    currentRecord.push(currentField);
    records.push(currentRecord);
  }

  return records;
}

function isHeaderRecord(record: string[]): boolean {
  if (record.length < 2) {
    return false;
  }
  const col0 = record[0].trim().toLowerCase();
  const col1 = record[1].trim().toLowerCase();

  if (col0 === 'ham' || col0 === 'spam') {
    return false;
  }

  return KNOWN_LABEL_HEADERS.has(col0) && KNOWN_TEXT_HEADERS.has(col1);
}

function normalizeLabel(rawLabel: string): SmsLabel | null {
  const cleaned = rawLabel.trim().toLowerCase();
  if (cleaned === 'ham' || cleaned === 'spam') {
    return cleaned;
  }
  return null;
}

function getDetectedFormatLabel(
  fileName: string,
  delimiter: ',' | '\t'
): ProcessedDataset['detectedFormat'] {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.tsv')) {
    return 'TSV';
  }
  if (lower.endsWith('.txt')) {
    return 'TXT (Tab-Separated)';
  }
  return delimiter === '\t' ? 'TSV' : 'CSV';
}

export function parseAndCleanDataset(
  fileContent: string,
  fileName: string,
  fileSizeBytes = fileContent.length
): ProcessedDataset {
  const cleanedContent = normalizeLineEndings(stripUtf8Bom(fileContent));
  if (cleanedContent.trim().length === 0) {
    throw new Error('The uploaded file is empty. Please choose a labelled SMS dataset.');
  }

  const delimiter = detectDelimiter(cleanedContent, fileName);
  const rawRecords =
    delimiter === '\t'
      ? parseTabSeparatedRecords(cleanedContent)
      : parseCsvRecords(cleanedContent);

  if (rawRecords.length === 0) {
    throw new Error('No rows could be parsed from the uploaded file.');
  }

  const hasHeaderRow = isHeaderRecord(rawRecords[0]);
  const dataRecords = hasHeaderRow ? rawRecords.slice(1) : rawRecords;

  if (dataRecords.length === 0) {
    throw new Error('The uploaded file only contains a header row and no SMS records.');
  }

  let missingOrEmptyCount = 0;
  let invalidLabelCount = 0;
  let duplicateCount = 0;

  const seenMessages = new Set<string>();
  const cleanedRows: ParsedDatasetRow[] = [];

  for (let i = 0; i < dataRecords.length; i += 1) {
    const record = dataRecords[i];
    const rawLabel = (record[0] ?? '').trim();
    const rawMessage = (record[1] ?? '').trim();
    const sourceRowNumber = hasHeaderRow ? i + 2 : i + 1;

    if (rawLabel.length === 0 || rawMessage.length === 0) {
      missingOrEmptyCount += 1;
      continue;
    }

    const parsedLabel = normalizeLabel(rawLabel);
    if (!parsedLabel) {
      invalidLabelCount += 1;
      continue;
    }

    if (seenMessages.has(rawMessage)) {
      duplicateCount += 1;
      continue;
    }

    seenMessages.add(rawMessage);
    const trace = preprocessSmsText(rawMessage);

    cleanedRows.push({
      rowNumber: sourceRowNumber,
      label: parsedLabel,
      rawMessage,
      tokens: trace.tokens,
    });
  }

  if (cleanedRows.length === 0) {
    throw new Error(
      'No valid labelled rows were found. Ensure column 1 contains "ham" or "spam" and column 2 contains the SMS text.'
    );
  }

  let spamCount = 0;
  let hamCount = 0;
  for (const row of cleanedRows) {
    if (row.label === 'spam') {
      spamCount += 1;
    } else {
      hamCount += 1;
    }
  }

  const cleanedCount = cleanedRows.length;
  const spamPercentage = Number(((spamCount / cleanedCount) * 100).toFixed(1));
  const hamPercentage = Number(((hamCount / cleanedCount) * 100).toFixed(1));

  return {
    fileName,
    fileSizeBytes,
    detectedFormat: getDetectedFormatLabel(fileName, delimiter),
    hasHeaderRow,
    metrics: {
      rawRowsParsed: dataRecords.length,
      missingOrEmptyCount,
      invalidLabelCount,
      duplicateCount,
      cleanedCount,
      spamCount,
      hamCount,
      spamPercentage,
      hamPercentage,
    },
    cleanedRows,
    previewRows: cleanedRows.slice(0, PREVIEW_ROW_LIMIT),
    bagOfWords: summarizeBagOfWords(cleanedRows, 12),
  };
}
