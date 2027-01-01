import { Card, Expense } from "./types";
import { fmtDate, fmtDateLong, mxn } from "./format";

export interface ReportInput {
  title: string;
  subtitle: string;
  items: Expense[];
  cards: Card[];
}

const total = (items: Expense[]) => items.reduce((s, e) => s + e.amount, 0);

const cardName = (cards: Card[], e: Expense) => {
  const c = cards.find((x) => x.id === e.cardId);
  return c ? `${c.bank} ${c.name} ${c.last4}` : "Cuenta";
};

/** Resumen de texto listo para WhatsApp. */
export function buildText({ title, subtitle, items, cards }: ReportInput) {
  const lines = items
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e) => `🛒 ${fmtDate(e.date)} · ${e.concept}${e.msiMonths ? ` (${e.msiMonths} MSI)` : ""} — *${mxn(e.amount)}*${e.receipt ? " 📎" : ""}`);
  return [`🧾 *${title}*`, `📅 ${subtitle}`, "", ...lines, "", `💰 *Total: ${mxn(total(items))}*`, `📦 ${items.length} compra${items.length === 1 ? "" : "s"}`].join("\n");
}

const toDataUrl = async (src: string) => {
  if (src.startsWith("data:")) return src;
  const blob = await (await fetch(src)).blob();
  return new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = rej; r.readAsDataURL(blob); });
};

const loadImg = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });

/** PDF: tabla de compras + total + tickets en páginas siguientes. */
export async function buildPdf({ title, subtitle, items, cards }: ReportInput): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 40;
  const sorted = items.slice().sort((a, b) => a.date.localeCompare(b.date));

  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, W, 90, "F");
  doc.setTextColor(255);
  doc.setFont("helvetica", "bold").setFontSize(22).text(title, M, 48);
  doc.setFont("helvetica", "normal").setFontSize(11).text(subtitle, M, 70);

  let y = 120;
  const head = () => {
    doc.setFillColor(243, 244, 246);
    doc.rect(M, y - 14, W - M * 2, 24, "F");
    doc.setTextColor(60).setFont("helvetica", "bold").setFontSize(10);
    doc.text("FECHA", M + 8, y + 2);
    doc.text("CONCEPTO", M + 80, y + 2);
    doc.text("TARJETA", M + 290, y + 2);
    doc.text("MONTO", W - M - 8, y + 2, { align: "right" });
    y += 26;
  };
  head();
  doc.setFont("helvetica", "normal").setFontSize(10);
  for (const e of sorted) {
    if (y > H - 100) {
      doc.addPage();
      y = 50;
      head();
      doc.setFont("helvetica", "normal").setFontSize(10);
    }
    doc.setTextColor(30);
    doc.text(fmtDate(e.date), M + 8, y);
    doc.text(doc.splitTextToSize(e.concept + (e.msiMonths ? ` (${e.msiMonths} MSI)` : ""), 200)[0], M + 80, y);
    doc.text(cardName(cards, e), M + 290, y);
    doc.text(mxn(e.amount), W - M - 8, y, { align: "right" });
    doc.setDrawColor(230).line(M, y + 8, W - M, y + 8);
    y += 22;
  }
  if (y > H - 90) {
    doc.addPage();
    y = 60;
  }
  y += 10;
  doc.setFillColor(238, 242, 255);
  doc.roundedRect(M, y, W - M * 2, 46, 8, 8, "F");
  doc.setTextColor(60).setFont("helvetica", "bold").setFontSize(12).text("TOTAL", M + 16, y + 28);
  doc.setTextColor(79, 70, 229).setFontSize(18).text(mxn(total(items)), W - M - 16, y + 30, { align: "right" });
  doc.setTextColor(120).setFont("helvetica", "normal").setFontSize(9).text(`Generado el ${fmtDateLong(new Date())}`, M, H - 30);

  // Tickets
  for (const e of sorted.filter((x) => x.receipt)) {
    try {
      const data = await toDataUrl(e.receipt!);
      const img = await loadImg(data);
      doc.addPage();
      doc.setTextColor(30).setFont("helvetica", "bold").setFontSize(13).text(`${e.concept} — ${mxn(e.amount)}`, M, 50);
      doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(110).text(`${fmtDateLong(e.date)} · ${cardName(cards, e)}`, M, 68);
      const maxW = W - M * 2;
      const maxH = H - 130;
      const k = Math.min(maxW / img.width, maxH / img.height);
      const w = img.width * k;
      doc.addImage(data, "JPEG", M + (maxW - w) / 2, 85, w, img.height * k);
    } catch {
      /* imagen inválida: se omite */
    }
  }
  return doc.output("blob");
}

export async function sharePdf(blob: Blob, name: string, title: string) {
  const file = new File([blob], name, { type: "application/pdf" });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title });
    return;
  }
  downloadBlob(blob, name);
}

export async function shareText(text: string) {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return;
    } catch {
      return; // cancelado
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
}

export function downloadBlob(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
