// ============================================
// Currency Helper - IQD / USD Support
// ============================================

export type CurrencyCode = 'IQD' | 'USD'

export interface CurrencySettings {
    exchangeRate: number  // 1 USD = X IQD
    defaultCurrency: CurrencyCode
}

const DEFAULT_EXCHANGE_RATE = 1480  // 1 USD = 1480 IQD (default)

// ---- Settings Storage ----
export function getExchangeRate(): number {
    const stored = localStorage.getItem('exchange_rate')
    return stored ? Number(stored) : DEFAULT_EXCHANGE_RATE
}

export function setExchangeRate(rate: number): void {
    localStorage.setItem('exchange_rate', String(rate))
}

export function getDefaultCurrency(): CurrencyCode {
    return (localStorage.getItem('default_currency') as CurrencyCode) || 'USD'
}

export function setDefaultCurrency(currency: CurrencyCode): void {
    localStorage.setItem('default_currency', currency)
}

// ---- Conversion ----
export function convertToIQD(amount: number, currency: CurrencyCode): number {
    if (currency === 'IQD') return amount
    return amount * getExchangeRate()
}

export function convertToUSD(amount: number, currency: CurrencyCode): number {
    if (currency === 'USD') return amount
    return amount / getExchangeRate()
}

export function convertCurrency(amount: number, fromCurrency: CurrencyCode, toCurrency: CurrencyCode): number {
    if (fromCurrency === toCurrency) return amount
    if (fromCurrency === 'USD' && toCurrency === 'IQD') return amount * getExchangeRate()
    return amount / getExchangeRate()
}

// ---- Formatting ----
export function formatPrice(amount: number, currency: CurrencyCode): string {
    if (currency === 'IQD') {
        return `${amount.toLocaleString()} د.ع`
    }
    return `$${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function formatDualPrice(amount: number, currency: CurrencyCode): { primary: string; secondary: string } {
    const rate = getExchangeRate()
    if (currency === 'USD') {
        return {
            primary: `$${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
            secondary: `${(amount * rate).toLocaleString()} د.ع`
        }
    }
    return {
        primary: `${amount.toLocaleString()} د.ع`,
        secondary: `$${(amount / rate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    }
}

// ---- UI Labels ----
export function currencyLabel(code: CurrencyCode): string {
    return code === 'IQD' ? 'دينار عراقي' : 'دولار أمريكي'
}

export function currencySymbol(code: CurrencyCode): string {
    return code === 'IQD' ? 'د.ع' : '$'
}
