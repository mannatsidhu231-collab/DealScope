export const formatCurrency = (value: number | undefined | null, currency = 'USD', unit: 'M' | 'K' | 'B' | 'auto' = 'auto'): string => {
  if (value == null) return '—';
  
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  
  const currencySymbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : `${currency} `;
  
  if (unit === 'auto') {
    if (abs >= 1_000_000_000) return `${sign}${currencySymbol}${(abs / 1_000_000_000).toFixed(1)}B`;
    if (abs >= 1_000_000) return `${sign}${currencySymbol}${(abs / 1_000_000).toFixed(1)}M`;
    if (abs >= 1_000) return `${sign}${currencySymbol}${(abs / 1_000).toFixed(0)}K`;
    return `${sign}${currencySymbol}${abs.toFixed(0)}`;
  }
  
  if (unit === 'B') return `${sign}${currencySymbol}${(abs / 1_000_000_000).toFixed(1)}B`;
  if (unit === 'M') return `${sign}${currencySymbol}${(abs / 1_000_000).toFixed(1)}M`;
  if (unit === 'K') return `${sign}${currencySymbol}${(abs / 1_000).toFixed(0)}K`;
  return `${sign}${currencySymbol}${abs.toFixed(0)}`;
};

export const formatPct = (value: number | undefined | null, decimals = 1): string => {
  if (value == null) return '—';
  return `${value >= 0 ? '+' : ''}${value.toFixed(decimals)}%`;
};

export const formatPctSimple = (value: number | undefined | null, decimals = 1): string => {
  if (value == null) return '—';
  return `${value.toFixed(decimals)}%`;
};

export const formatMultiple = (value: number | undefined | null, decimals = 1): string => {
  if (value == null) return '—';
  return `${value.toFixed(decimals)}x`;
};

export const formatDate = (date: string | Date | undefined | null): string => {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

export const formatRelativeDate = (date: string | Date | undefined | null): string => {
  if (!date) return '—';
  const d = new Date(date);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  if (days < 365) return `${Math.floor(days / 30)} months ago`;
  return `${Math.floor(days / 365)} years ago`;
};

export const severityOrder: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };
