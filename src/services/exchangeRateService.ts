import { AllCurrencyCode, CurrencyCode, ExchangeRatesConfig } from '../types';

export interface ActiveExchangeRates {
  etbPerUsd: number;
  etbPerEur: number;
  mode: 'live' | 'manual' | 'fallback';
  sourceLabel: string;
  updatedDate: string;
  isIndicative: true;
}

export const DEFAULT_FALLBACK_RATES: ActiveExchangeRates = {
  etbPerUsd: 128.5,
  etbPerEur: 138.8,
  mode: 'fallback',
  sourceLabel: 'Illustrative Demo Rate (Not Live or Verified)',
  updatedDate: 'Demo Reference',
  isIndicative: true,
};

export async function fetchLiveEtbRates(): Promise<ActiveExchangeRates | null> {
  return DEFAULT_FALLBACK_RATES;
}

export function resolveEffectiveRates(
  liveRates: ActiveExchangeRates | null,
  adminConfig?: ExchangeRatesConfig
): ActiveExchangeRates {
  if (adminConfig && adminConfig.etbPerUsd > 1 && adminConfig.etbPerEur > 1) {
    return {
      etbPerUsd: adminConfig.etbPerUsd,
      etbPerEur: adminConfig.etbPerEur,
      mode: adminConfig.mode === 'manual' ? 'manual' : 'fallback',
      sourceLabel: 'Illustrative Demo Rate (Not Live or Verified)',
      updatedDate: adminConfig.updatedDate || 'Demo Reference',
      isIndicative: true,
    };
  }

  if (liveRates) return liveRates;

  return DEFAULT_FALLBACK_RATES;
}

export function getEtbPerCurrencyMap(rates: ActiveExchangeRates = DEFAULT_FALLBACK_RATES): Record<AllCurrencyCode, number> {
  // How many ETB equals 1 unit of target currency
  const etbPerUsd = rates.etbPerUsd || DEFAULT_FALLBACK_RATES.etbPerUsd;
  const etbPerEur = rates.etbPerEur || DEFAULT_FALLBACK_RATES.etbPerEur;
  return {
    ETB: 1,
    USD: etbPerUsd,
    EUR: etbPerEur,
    GBP: etbPerUsd * 1.26,
    AED: etbPerUsd / 3.67,
  };
}

export function convertCurrencyAmount(
  amount: number,
  fromCurrency: AllCurrencyCode = 'ETB',
  toCurrency: AllCurrencyCode = 'ETB',
  rates: ActiveExchangeRates = DEFAULT_FALLBACK_RATES
): number {
  if (!Number.isFinite(amount)) return 0;
  if (fromCurrency === toCurrency) return amount;
  const map = getEtbPerCurrencyMap(rates);
  const amountInEtb = amount * (map[fromCurrency] || 1);
  return amountInEtb / (map[toCurrency] || 1);
}

export function normalizeDisplayCurrency(code?: string): CurrencyCode {
  if (code === 'USD' || code === 'EUR' || code === 'ETB') return code;
  return 'ETB';
}
