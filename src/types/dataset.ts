export type SmsLabel = 'ham' | 'spam';

export interface ParsedDatasetRow {
  rowNumber: number;
  label: SmsLabel;
  rawMessage: string;
  tokens: string[];
}

export interface DatasetQualityMetrics {
  rawRowsParsed: number;
  missingOrEmptyCount: number;
  invalidLabelCount: number;
  duplicateCount: number;
  cleanedCount: number;
  spamCount: number;
  hamCount: number;
  spamPercentage: number;
  hamPercentage: number;
}

export interface VocabularyTokenStats {
  token: string;
  totalCount: number;
  spamCount: number;
  hamCount: number;
}

export interface BagOfWordsSummary {
  vocabularySize: number;
  totalTokenCount: number;
  topTokens: VocabularyTokenStats[];
}

export interface ProcessedDataset {
  fileName: string;
  fileSizeBytes: number;
  detectedFormat: 'CSV' | 'TSV' | 'TXT (Tab-Separated)';
  hasHeaderRow: boolean;
  metrics: DatasetQualityMetrics;
  cleanedRows: ParsedDatasetRow[];
  previewRows: ParsedDatasetRow[];
  bagOfWords: BagOfWordsSummary;
}
