export function isInCalibration(calibrationUntil: string | null, nowMs: number): boolean {
  if (!calibrationUntil) return false;
  return new Date(calibrationUntil).getTime() > nowMs;
}

export function computePercentile(values: number[], p: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(idx, sorted.length - 1))];
}

export interface ThresholdSuggestion {
  suggestedVocThreshold: number;
  suggestedUsageThreshold: number;
}

export function suggestThresholds(params: {
  vocReadings: number[];
  usagePerDay: number[];
  vocP: number;
  usageP: number;
}): ThresholdSuggestion | null {
  const { vocReadings, usagePerDay, vocP, usageP } = params;
  if (vocReadings.length === 0 || usagePerDay.length === 0) return null;
  const rawVoc = computePercentile(vocReadings, vocP);
  const rawUsage = computePercentile(usagePerDay, usageP);
  if (rawVoc === null || rawUsage === null) return null;
  return {
    suggestedVocThreshold: Math.floor(rawVoc),
    suggestedUsageThreshold: Math.floor(rawUsage),
  };
}
