import { CURRENCY_SIGN } from '../data/org';
import type { Currency } from '../types';

export function money(v: number, currency: Currency | string = 'CNY'): string {
  const n = Number(v) || 0;
  const sign = CURRENCY_SIGN[currency] ?? '¥';
  const body = n.toLocaleString('zh-CN', { maximumFractionDigits: 0 });
  return `${sign} ${body}`;
}

export function wan(v: number): string {
  return `${(v / 10000).toLocaleString('zh-CN', { maximumFractionDigits: 1 })} 万`;
}

export function pct(v: number, digits = 1): string {
  return `${(v * 100).toFixed(digits)}%`;
}

export function shortDate(d: string): string {
  return d ? d.slice(0, 10) : '—';
}

export function nowStamp(date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())} ${p(date.getHours())}:${p(date.getMinutes())}`;
}

export function nowDate(date = new Date()): string {
  return nowStamp(date).slice(0, 10);
}

export function uid(prefix = ''): string {
  const rnd = Math.random().toString(36).slice(2, 10);
  return `${prefix}${Date.now().toString(36)}${rnd}`;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}
