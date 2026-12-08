import type {
  BagOfWordsSummary,
  ParsedDatasetRow,
  VocabularyTokenStats,
} from '../types/dataset';

export interface DocumentBowEntry {
  token: string;
  documentFrequency: number;
  datasetTotalFrequency: number;
}

export function summarizeBagOfWords(
  cleanedRows: ParsedDatasetRow[],
  topLimit = 12
): BagOfWordsSummary {
  const statsMap = new Map<string, VocabularyTokenStats>();
  let totalTokenCount = 0;

  for (const row of cleanedRows) {
    for (const token of row.tokens) {
      totalTokenCount += 1;
      let entry = statsMap.get(token);
      if (!entry) {
        entry = {
          token,
          totalCount: 0,
          spamCount: 0,
          hamCount: 0,
        };
        statsMap.set(token, entry);
      }
      entry.totalCount += 1;
      if (row.label === 'spam') {
        entry.spamCount += 1;
      } else {
        entry.hamCount += 1;
      }
    }
  }

  const sortedTokens = Array.from(statsMap.values()).sort((a, b) => {
    if (b.totalCount !== a.totalCount) {
      return b.totalCount - a.totalCount;
    }
    return a.token.localeCompare(b.token);
  });

  return {
    vocabularySize: statsMap.size,
    totalTokenCount,
    topTokens: sortedTokens.slice(0, topLimit),
  };
}

export function computeDocumentBowVector(
  documentTokens: string[],
  vocabulary: VocabularyTokenStats[]
): DocumentBowEntry[] {
  const docCounts = new Map<string, number>();
  for (const token of documentTokens) {
    docCounts.set(token, (docCounts.get(token) ?? 0) + 1);
  }

  return vocabulary.map((vocabItem) => ({
    token: vocabItem.token,
    documentFrequency: docCounts.get(vocabItem.token) ?? 0,
    datasetTotalFrequency: vocabItem.totalCount,
  }));
}
