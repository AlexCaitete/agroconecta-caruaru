import { DEMO_TODAY } from "../data/seed";
import type { Unit } from "../types";

const months = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const monthsLong = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
export function toISO(date: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}
/** "20 dez 2026" */
export function fmtDate(iso: string): string {
  if (!iso) return "—";
  const d = parseISO(iso);
  return `${String(d.getDate()).padStart(2, "0")} ${months[d.getMonth()]} ${d.getFullYear()}`;
}
/** "20 dez" */
export function fmtDay(iso: string): string {
  if (!iso) return "—";
  const d = parseISO(iso);
  return `${String(d.getDate()).padStart(2, "0")} ${months[d.getMonth()]}`;
}
export function fmtMonthYear(year: number, month: number): string {
  const name = monthsLong[month];
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} de ${year}`;
}
export function monthLabel(iso: string): string {
  const d = parseISO(iso);
  return `${months[d.getMonth()]} ${d.getFullYear()}`;
}
/** "Hoje, 08:20" / "Ontem, 17:40" / "28 nov, 09:00" — relativo a DEMO_TODAY. */
export function fmtWhen(iso: string): string {
  const day = iso.slice(0, 10);
  const time = iso.length > 10 ? `, ${iso.slice(11, 16)}` : "";
  const diff = daysBetween(day, DEMO_TODAY);
  if (diff === 0) return `Hoje${time}`;
  if (diff === 1) return `Ontem${time}`;
  return `${fmtDay(day)}${time}`;
}
export function daysBetween(from: string, to: string): number {
  const ms = parseISO(to).getTime() - parseISO(from).getTime();
  return Math.round(ms / 86400000);
}
export function daysUntil(iso: string): number {
  return daysBetween(DEMO_TODAY, iso);
}
export function harvestLabel(iso: string, progress?: number): string {
  const n = daysUntil(iso);
  if (progress === 100) return "Colhida";
  if (n < 0) return "Colheita atrasada";
  if (n === 0) return "Colheita hoje";
  if (n <= 3) return "Pronto para colher";
  return `Colheita em ${n} dias`;
}
export function fmtNum(n: number, digits = 0): string {
  return n.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
export function fmtQty(q: number, unit: Unit | string): string {
  return `${fmtNum(q, Number.isInteger(q) ? 0 : 1)} ${unit}`;
}
export function fmtTons(t: number): string {
  return `${fmtNum(t, t < 10 && !Number.isInteger(t) ? 1 : 0)} t`;
}
/** Converte quantidades para toneladas (maços/unidades: aproximação demonstrativa de 1 kg). */
export function toTons(q: number, unit: Unit): number {
  if (unit === "t") return q;
  return q / 1000;
}
export function uid(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
/** minúsculas e sem acentos, para busca. */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}
export function matches(query: string, ...fields: string[]): boolean {
  const q = norm(query.trim());
  if (!q) return true;
  return fields.some((f) => norm(f).includes(q));
}
export function initials(name: string): string {
  const parts = name.split(" ").filter(Boolean);
  if (!parts.length) return "AC";
  return (parts[0][0] + (parts[1]?.[0] || "")).toUpperCase();
}

export function addDays(iso: string, days: number): string {
  const d = parseISO(iso);
  d.setDate(d.getDate() + days);
  return toISO(d);
}
/** Ciclo médio (dias) por cultura — valores demonstrativos para a previsão de colheita. */
export const cycleDays: Record<string, number> = {
  Tomate: 75,
  Milho: 100,
  Feijão: 70,
  Macaxeira: 180,
  Coentro: 40,
  Alface: 45,
  Inhame: 240,
  Hortaliças: 50,
};
/** "Tomate cereja" → "Tomate" (cultura base usada para cruzar oportunidades e demandas). */
export function baseCulture(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}
export function sameCulture(a: string, b: string): boolean {
  return norm(baseCulture(a)) === norm(baseCulture(b));
}
export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}
