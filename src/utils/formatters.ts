import { AllCurrencyCode, CurrencyCode, FIELD_LIMITS } from '../types';
import {
  ActiveExchangeRates,
  convertCurrencyAmount,
  DEFAULT_FALLBACK_RATES,
} from '../services/exchangeRateService';

export const CURRENCY_LABELS: Record<CurrencyCode, { code: CurrencyCode; name: string; symbol: string }> = {
  ETB: { code: 'ETB', name: 'Ethiopian Birr', symbol: 'ETB' },
  USD: { code: 'USD', name: 'US Dollar', symbol: '$' },
  EUR: { code: 'EUR', name: 'Euro', symbol: '€' },
};

const CURRENCY_PREFIXES: Record<AllCurrencyCode, string> = {
  ETB: 'ETB ',
  USD: '$',
  EUR: '€',
  GBP: '£',
  AED: 'AED ',
};

export function formatPrice(
  amount: number,
  sourceCurrency: AllCurrencyCode = 'ETB',
  displayCurrency?: AllCurrencyCode,
  listingType?: 'buy' | 'rent' | 'commercial',
  rates: ActiveExchangeRates = DEFAULT_FALLBACK_RATES
): string {
  const target: AllCurrencyCode = displayCurrency || sourceCurrency || 'ETB';
  const converted = Math.round(convertCurrencyAmount(amount, sourceCurrency, target, rates));
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(converted);
  const suffix = listingType === 'rent' ? ' / mo' : '';
  return `${CURRENCY_PREFIXES[target]}${formatted}${suffix}`;
}

export function formatCompactPrice(
  amount: number,
  sourceCurrency: AllCurrencyCode = 'ETB',
  displayCurrency?: AllCurrencyCode,
  rates: ActiveExchangeRates = DEFAULT_FALLBACK_RATES
): string {
  const target: AllCurrencyCode = displayCurrency || sourceCurrency || 'ETB';
  const converted = convertCurrencyAmount(amount, sourceCurrency, target, rates);
  if (converted >= 1_000_000) {
    return `${CURRENCY_PREFIXES[target]}${(converted / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (converted >= 1_000) {
    return `${CURRENCY_PREFIXES[target]}${Math.round(converted / 1_000)}K`;
  }
  return `${CURRENCY_PREFIXES[target]}${Math.round(converted)}`;
}

export function clampString(value: string | undefined | null, maxLen: number): string {
  if (!value) return '';
  return value.trim().slice(0, maxLen);
}

export function sanitizeId(value: string): string {
  const cleaned = value.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `id_${Date.now()}`;
}

export function sanitizeSlug(value: string): string {
  const cleaned = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 100);
  return cleaned || `page-${Date.now()}`;
}

export function sanitizeStringArray(
  arr: string[] | undefined,
  maxCount: number = FIELD_LIMITS.ARRAY_MAX,
  maxLen: number = 120
): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => clampString(String(item), maxLen))
    .filter(Boolean)
    .slice(0, maxCount);
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return sanitizeId(`${prefix}_${Date.now()}_${rand}`);
}

export function formatTimestamp(ts: unknown): string {
  if (!ts) return 'Just now';
  if (
    typeof ts === 'object' &&
    ts !== null &&
    'toDate' in ts &&
    typeof (ts as { toDate: () => Date }).toDate === 'function'
  ) {
    return (ts as { toDate: () => Date }).toDate().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  if (typeof ts === 'string' || typeof ts === 'number') {
    const d = new Date(ts);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
  }
  return 'Recent';
}

/**
 * Validates user- or CMS-supplied URLs, allowing only HTTP(S) URLs
 * or explicit same-origin asset paths (`/src/assets/...`) when enabled.
 */
export function sanitizeSafeUrl(
  value: string | undefined | null,
  options: { allowRelativeAsset?: boolean } = {}
): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (!trimmed) return '';

  if (options.allowRelativeAsset) {
    if (trimmed.startsWith('/src/assets/') && !trimmed.includes('..') && !trimmed.startsWith('//')) {
      return trimmed;
    }
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }

  return '';
}

