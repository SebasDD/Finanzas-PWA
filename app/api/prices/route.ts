import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const TTL = 60_000; // cach√© breve en memoria para evitar l√≠mites de tasa
const cache = new Map<string, { t: number; v: unknown }>();

async function cached<T>(key: string, fn: () => Promise<T>): Promise<T | null> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < TTL) return hit.v as T;
  try {
    const v = await fn();
    cache.set(key, { t: Date.now(), v });
    return v;
  } catch {
    return (hit?.v as T) ?? null; // si falla, sirve lo √∫ltimo conocido
  }
}

const KEY = process.env.FINNHUB_API_KEY;
const FH = "https://finnhub.io/api/v1";

const fh = async (path: string) => {
  const r = await fetch(`${FH}${path}${path.includes("?") ? "&" : "?"}token=${KEY}`, { cache: "no-store" });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
};

// Acciones / ETFs (EE.UU.) en USD
const stock = (sym: string) =>
  cached(`s:${sym}`, async () => {
    const j = await fh(`/quote?symbol=${encodeURIComponent(sym)}`);
    if (!j.c) throw new Error("no quote");
    return { price: Number(j.c), currency: "USD" as const };
  });

// Cripto vÌa Finnhub (Binance USDT)
const coin = (sym: string) =>
  cached(`c:${sym}`, async () => {
    const j = await fh(`/quote?symbol=${encodeURIComponent(`BINANCE:${sym}USDT`)}`);
    if (!j.c) throw new Error("no quote");
    return { price: Number(j.c), currency: "USD" as const };
  });

const usdmxn = () =>
  cached("fx", async () => {
    const j = await fh("/forex/rates?base=USD");
    const v = Number(j.quote?.MXN);
    if (!v) throw new Error("no fx");
    return { price: v };
  });

const GECKO: Record<string, string> = {
  BTC: "bitcoin", ETH: "ethereum", SOL: "solana", ADA: "cardano", XRP: "ripple", DOGE: "dogecoin",
  BNB: "binancecoin", DOT: "polkadot", LTC: "litecoin", AVAX: "avalanche-2", LINK: "chainlink", MATIC: "matic-network",
};

const gecko = (symbols: string[]) =>
  cached(`g:${symbols.join(",")}`, async () => {
    const ids = symbols.map((s) => GECKO[s]).filter(Boolean).join(",");
    if (!ids) return {} as Record<string, number>;
    const r = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`, { cache: "no-store" });
    if (!r.ok) throw new Error(String(r.status));
    const j = await r.json();
    const out: Record<string, number> = {};
    for (const s of symbols) if (GECKO[s] && j[GECKO[s]]) out[s] = j[GECKO[s]].usd;
    return out;
  });

const clean = (v: string | null) =>
  (v ?? "").split(",").map((s) => s.trim().toUpperCase()).filter((s) => /^[A-Z0-9.\-=^]{1,15}$/.test(s)).slice(0, 40);

export async function GET(req: NextRequest) {
  if (!KEY) return NextResponse.json({ error: "Falta FINNHUB_API_KEY" }, { status: 500 });
  const stocks = clean(req.nextUrl.searchParams.get("stocks"));
  const crypto = clean(req.nextUrl.searchParams.get("crypto"));

  const prices: Record<string, { price: number; currency: string }> = {};
  const [fx, sq, cq] = await Promise.all([usdmxn(), Promise.all(stocks.map(stock)), Promise.all(crypto.map(coin))]);
  sq.forEach((q, i) => q && (prices[stocks[i]] = q));
  cq.forEach((q, i) => q && (prices[crypto[i]] = q));

  // Respaldo CoinGecko para cripto que Finnhub no resolviÛ
  const missing = crypto.filter((s) => !prices[s]);
  if (missing.length) {
    const cg = await gecko(missing);
    if (cg) for (const s of Object.keys(cg)) prices[s] = { price: cg[s], currency: "USD" };
  }

  return NextResponse.json(
    { prices, fx: fx?.price ?? null, updatedAt: new Date().toISOString() },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } }
  );
}