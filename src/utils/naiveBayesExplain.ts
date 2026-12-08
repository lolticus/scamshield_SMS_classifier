import type { TrainedNaiveBayesModel } from './naiveBayes';

export type TokenInfluenceDirection = 'spam' | 'ham' | 'neutral' | 'oov';

export interface AnnotatedSmsSegment {
  text: string;
  isWord: boolean;
  normalizedToken: string | null;
  inVocabulary: boolean;
  logLikelihoodRatio: number | null;
  direction: TokenInfluenceDirection;
}

export interface TopContributingToken {
  token: string;
  occurrencesInMessage: number;
  logLikelihoodRatio: number;
  direction: 'spam' | 'ham' | 'neutral';
}

export interface PredictionExplanation {
  estimatedSpamProbability: number;
  estimatedHamProbability: number;
  segments: AnnotatedSmsSegment[];
  topContributingTokens: TopContributingToken[];
  oovTokenCount: number;
  knownTokenCount: number;
}

/**
 * Numerically stable log-sum-exp normalization converting log-posterior scores
 * into an uncalibrated relative probability estimate:
 * P(spam | x) = 1 / (1 + exp(logScoreHam - logScoreSpam))
 */
export function computePosteriorProbabilities(
  spamLogPosterior: number,
  hamLogPosterior: number
): { spamProbability: number; hamProbability: number } {
  const diff = hamLogPosterior - spamLogPosterior;

  let spamProbability: number;
  if (diff > 700) {
    spamProbability = 0;
  } else if (diff < -700) {
    spamProbability = 1;
  } else {
    spamProbability = 1 / (1 + Math.exp(diff));
  }

  return {
    spamProbability,
    hamProbability: 1 - spamProbability,
  };
}

/**
 * Splits raw SMS text into alternating word ([a-zA-Z0-9]+) and separator segments
 * so inline highlights preserve original punctuation and spacing while matching
 * the exact token normalization used by preprocessSmsText.
 */
export function explainMessagePrediction(
  model: TrainedNaiveBayesModel,
  rawText: string,
  spamLogPosterior: number,
  hamLogPosterior: number,
  topLimit = 8
): PredictionExplanation {
  const { spamProbability, hamProbability } = computePosteriorProbabilities(
    spamLogPosterior,
    hamLogPosterior
  );

  const segments: AnnotatedSmsSegment[] = [];
  const tokenStatsMap = new Map<
    string,
    { occurrences: number; logLikelihoodRatio: number }
  >();

  let oovTokenCount = 0;
  let knownTokenCount = 0;

  const partRegex = /([a-zA-Z0-9]+|[^a-zA-Z0-9]+)/g;
  const matches = rawText.match(partRegex) ?? [];

  for (const part of matches) {
    const isWord = /^[a-zA-Z0-9]+$/.test(part);
    if (!isWord) {
      segments.push({
        text: part,
        isWord: false,
        normalizedToken: null,
        inVocabulary: false,
        logLikelihoodRatio: null,
        direction: 'neutral',
      });
      continue;
    }

    const normalizedToken = part.toLowerCase();
    if (!model.vocabulary.has(normalizedToken)) {
      oovTokenCount += 1;
      segments.push({
        text: part,
        isWord: true,
        normalizedToken,
        inVocabulary: false,
        logLikelihoodRatio: null,
        direction: 'oov',
      });
      continue;
    }

    knownTokenCount += 1;
    const logPWordGivenSpam = model.logLikelihoods.spam.get(normalizedToken) ?? 0;
    const logPWordGivenHam = model.logLikelihoods.ham.get(normalizedToken) ?? 0;
    const logLikelihoodRatio = logPWordGivenSpam - logPWordGivenHam;

    const direction: TokenInfluenceDirection =
      logLikelihoodRatio > 0
        ? 'spam'
        : logLikelihoodRatio < 0
          ? 'ham'
          : 'neutral';

    segments.push({
      text: part,
      isWord: true,
      normalizedToken,
      inVocabulary: true,
      logLikelihoodRatio,
      direction,
    });

    const existing = tokenStatsMap.get(normalizedToken);
    if (existing) {
      existing.occurrences += 1;
    } else {
      tokenStatsMap.set(normalizedToken, {
        occurrences: 1,
        logLikelihoodRatio,
      });
    }
  }

  const topContributingTokens: TopContributingToken[] = Array.from(
    tokenStatsMap.entries()
  )
    .map(([token, stats]) => ({
      token,
      occurrencesInMessage: stats.occurrences,
      logLikelihoodRatio: stats.logLikelihoodRatio,
      direction:
        stats.logLikelihoodRatio > 0
          ? ('spam' as const)
          : stats.logLikelihoodRatio < 0
            ? ('ham' as const)
            : ('neutral' as const),
    }))
    .sort((a, b) => {
      const absDiff =
        Math.abs(b.logLikelihoodRatio) - Math.abs(a.logLikelihoodRatio);
      if (absDiff !== 0) {
        return absDiff;
      }
      return a.token.localeCompare(b.token);
    })
    .slice(0, topLimit);

  return {
    estimatedSpamProbability: spamProbability,
    estimatedHamProbability: hamProbability,
    segments,
    topContributingTokens,
    oovTokenCount,
    knownTokenCount,
  };
}
