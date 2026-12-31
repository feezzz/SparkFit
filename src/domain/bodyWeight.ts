import type { BodyWeightEntry, BodyWeightSummary } from '../types/fitness';
import { formatLocalDate, parseLocalDate } from './dateUtils';
import { createId } from './planResolver';

export function isBodyWeightDate(date: unknown): date is string {
  return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    formatLocalDate(parseLocalDate(date)) === date;
}

export function normalizeWeightKg(value: number): number {
  return Math.round(Math.min(300, Math.max(20, value)) * 10) / 10;
}

export function upsertBodyWeightEntry(
  entries: BodyWeightEntry[] = [],
  input: Pick<BodyWeightEntry, 'date' | 'weightKg' | 'note'>,
  nowIso: string
): BodyWeightEntry[] {
  const { date, weightKg, note } = input;
  if (!Number.isFinite(weightKg) || weightKg <= 0 || !isBodyWeightDate(date)) return [...entries];

  const previous = entries.find((entry) => entry.date === date);
  const next = entries.filter((entry) => entry.date !== date);
  next.push({
    id: previous?.id ?? createId('bw'),
    date,
    weightKg: normalizeWeightKg(weightKg),
    note,
    updatedAt: nowIso,
  });
  return next.sort((a, b) => b.date.localeCompare(a.date));
}

export function deleteBodyWeightEntry(
  entries: BodyWeightEntry[] = [],
  idOrDate: string
): BodyWeightEntry[] {
  return entries.filter((entry) => entry.id !== idOrDate && entry.date !== idOrDate);
}

export function computeBodyWeightSummary(entries: BodyWeightEntry[] = []): BodyWeightSummary {
  const trend = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const latest = trend[trend.length - 1] ?? null;
  const previous = trend[trend.length - 2] ?? null;
  let minWeightKg = latest?.weightKg ?? null;
  let maxWeightKg = latest?.weightKg ?? null;
  for (const { weightKg } of trend) {
    if (minWeightKg === null || weightKg < minWeightKg) minWeightKg = weightKg;
    if (maxWeightKg === null || weightKg > maxWeightKg) maxWeightKg = weightKg;
  }
  return {
    latest,
    previous,
    deltaKg: latest && previous ? Math.round((latest.weightKg - previous.weightKg) * 10) / 10 : null,
    minWeightKg,
    maxWeightKg,
    totalRecords: trend.length,
    trend,
  };
}
