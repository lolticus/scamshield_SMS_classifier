export interface PreprocessingTrace {
  raw: string;
  lowercased: string;
  punctuationStripped: string;
  whitespaceNormalized: string;
  tokens: string[];
}

export function lowercaseText(input: string): string {
  return input.toLowerCase();
}

export function stripPunctuationAndSpecialChars(input: string): string {
  // Replace non-alphanumeric characters with spaces so hyphenated or punctuated
  // words separate cleanly instead of merging together.
  return input.replace(/[^a-z0-9\s]/g, ' ');
}

export function normalizeWhitespace(input: string): string {
  return input.replace(/\s+/g, ' ').trim();
}

export function tokenizeWords(normalizedText: string): string[] {
  if (!normalizedText) {
    return [];
  }
  return normalizedText.split(' ').filter((token) => token.length > 0);
}

export function preprocessSmsText(rawText: string): PreprocessingTrace {
  const lowercased = lowercaseText(rawText);
  const punctuationStripped = stripPunctuationAndSpecialChars(lowercased);
  const whitespaceNormalized = normalizeWhitespace(punctuationStripped);
  const tokens = tokenizeWords(whitespaceNormalized);

  return {
    raw: rawText,
    lowercased,
    punctuationStripped,
    whitespaceNormalized,
    tokens,
  };
}
