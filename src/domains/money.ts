export const precision = {
  AUD: 2,
  CAD: 2,
  CNY: 2,
  EUR: 2,
  GBP: 2,
  HKD: 2,
  JPY: 0,
  KRW: 0,
  KWD: 3,
  NZD: 2,
  SGD: 2,
  USD: 2,
  VND: 0,
};
export type Currency = keyof typeof precision;
export type Money = Readonly<{ currency: Currency; minor: number }>;

export function parseMoney(value: string, currency: Currency): Money | undefined {
  const digits = precision[currency];
  if (!Object.hasOwn(precision, currency) || !/^\d+([.,]\d+)?$/.test(value)) return;
  const [whole, fraction = ""] = value.split(/[.,]/);
  if (fraction.length > digits) return;
  const minor = Number(whole + fraction.padEnd(digits, "0"));
  if (Number.isSafeInteger(minor)) return { currency, minor };
}

export function addMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) throw new RangeError("Expected one currency");
  const minor = a.minor + b.minor;
  if (![a.minor, b.minor, minor].every((n) => Number.isSafeInteger(n) && n >= 0)) {
    throw new RangeError("Expected safe non-negative minor units");
  }
  return { currency: a.currency, minor };
}
