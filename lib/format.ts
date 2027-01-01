export const mxn = (n: number, decimals = 2) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n || 0);

export const num = (n: number, d = 2) => new Intl.NumberFormat("es-MX", { maximumFractionDigits: d }).format(n);

export const pct = (n: number) => `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`;

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 3) | 8).toString(16); });

export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const parse = (s: string) => new Date(s + "T12:00:00");

export const today = () => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  return d;
};

export const daysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();

export const addMonths = (d: Date, n: number) => {
  const day = d.getDate();
  const t = new Date(d.getFullYear(), d.getMonth() + n, 1, 12);
  t.setDate(Math.min(day, daysInMonth(t.getFullYear(), t.getMonth())));
  return t;
};

export const addDays = (d: Date, n: number) => {
  const t = new Date(d);
  t.setDate(t.getDate() + n);
  return t;
};

export const diffDays = (a: Date, b: Date) => Math.round((a.getTime() - b.getTime()) / 86400000);

export const fmtDate = (s: string | Date) =>
  new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short" }).format(typeof s === "string" ? parse(s) : s);

export const fmtDateLong = (s: string | Date) =>
  new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", year: "numeric" }).format(typeof s === "string" ? parse(s) : s);

export const monthLabel = (key: string, long = false) => {
  const [y, m] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("es-MX", { month: long ? "long" : "short", ...(long ? { year: "numeric" } : {}) }).format(new Date(y, m - 1, 1));
};

export const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

export const CATEGORIES: Record<string, string> = {
  Comida: "🍽️",
  Súper: "🛒",
  Transporte: "🚗",
  Servicios: "💡",
  Salud: "💊",
  Ocio: "🎬",
  Compras: "🛍️",
  Hogar: "🏠",
  Educación: "📚",
  Otros: "📦",
};
export const INCOME_CATEGORIES = ["Venta", "Reembolso", "Extra", "Regalo", "Otros"];
export const CARD_COLORS = ["#1e3a8a", "#6d28d9", "#b45309", "#0f766e", "#be123c", "#18181b", "#0369a1"];
export const MSI_OPTIONS = [3, 6, 9, 12, 15, 18, 24];
