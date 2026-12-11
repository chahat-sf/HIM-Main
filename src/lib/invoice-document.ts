import type { BusinessProfile, GstBreakup } from "@/lib/business";

export type InvoiceLineInput = {
	name: string;
	hsnCode?: string | null;
	size: string;
	color: string;
	qty: number;
	unitPriceCents: number;
};

/** Cropped dark logo for light invoice / PDF / email backgrounds. */
export const INVOICE_LOGO_PATH = "/homepage/him-logo-dark.png";

export type InvoiceDocumentModel = {
	invoiceNumber: string;
	orderNumber: string;
	placedAtLabel: string;
	currency: string;
	subtotalCents: number;
	taxCents: number;
	totalCents: number;
	paymentId: string | null;
	paymentMethod?: string | null;
	customerName?: string;
	customerEmail?: string;
	customerPhone?: string;
	buyerGstin?: string | null;
	buyerCompanyName?: string | null;
	addressLines?: string[];
	business: BusinessProfile;
	gst: GstBreakup;
	billTo: string[];
	items: InvoiceLineInput[];
	/**
	 * Logo image src. Web pages use the public path; PDF embeds a data URI
	 * so Chromium can render without network access.
	 */
	logoSrc?: string;
};

export function formatInvoiceMoney(cents: number, currency = "INR"): string {
	const amount = (Number(cents) || 0) / 100;
	if (currency === "INR") {
		return `₹${amount.toLocaleString("en-IN", {
			minimumFractionDigits: 2,
			maximumFractionDigits: 2,
		})}`;
	}
	return `${amount.toFixed(2)} ${currency}`;
}

export function formatInvoiceDate(
	value: Date | string | null | undefined,
): string {
	if (!value) return "—";
	try {
		const date = value instanceof Date ? value : new Date(value);
		if (Number.isNaN(date.getTime())) return "—";
		return date.toLocaleDateString("en-GB", {
			day: "2-digit",
			month: "long",
			year: "numeric",
			timeZone: "Asia/Kolkata",
		});
	} catch {
		return "—";
	}
}

/** Indian financial year invoice number, e.g. HIM/2627/00001 (Apr–Mar FY). */
export function formatInvoiceNumber(
	orderId: number,
	placedAt: Date | string | null | undefined,
): string {
	let d = new Date();
	if (placedAt) {
		const parsed = placedAt instanceof Date ? placedAt : new Date(placedAt);
		if (!Number.isNaN(parsed.getTime())) d = parsed;
	}
	const month = d.getMonth() + 1;
	const year = d.getFullYear();
	const fyStart = month >= 4 ? year : year - 1;
	const fyEnd = fyStart + 1;
	const fy = `${String(fyStart).slice(-2)}${String(fyEnd).slice(-2)}`;
	const seq = String(Math.max(1, Number(orderId) || 1)).padStart(5, "0");
	return `HIM/${fy}/${seq}`;
}

export function invoiceLineAmounts(
	item: InvoiceLineInput,
	taxCents: number,
	totalCents: number,
): {
	lineIncl: number;
	lineTax: number;
	lineTaxable: number;
	unitTaxable: number;
} {
	const lineIncl = item.unitPriceCents * item.qty;
	const lineTax = Math.round((lineIncl * taxCents) / Math.max(totalCents, 1));
	const lineTaxable = lineIncl - lineTax;
	const unitTaxable = Math.round(lineTaxable / Math.max(item.qty, 1));
	return {
		lineIncl,
		lineTax,
		lineTaxable,
		unitTaxable,
	};
}

export function effectiveGstRatePercent(
	taxCents: number,
	subtotalCents: number,
): number {
	if (taxCents <= 0 || subtotalCents <= 0) return 18;
	return Math.round((taxCents / subtotalCents) * 1000) / 10;
}

const ONES = [
	"",
	"ONE",
	"TWO",
	"THREE",
	"FOUR",
	"FIVE",
	"SIX",
	"SEVEN",
	"EIGHT",
	"NINE",
	"TEN",
	"ELEVEN",
	"TWELVE",
	"THIRTEEN",
	"FOURTEEN",
	"FIFTEEN",
	"SIXTEEN",
	"SEVENTEEN",
	"EIGHTEEN",
	"NINETEEN",
];

const TENS = [
	"",
	"",
	"TWENTY",
	"THIRTY",
	"FORTY",
	"FIFTY",
	"SIXTY",
	"SEVENTY",
	"EIGHTY",
	"NINETY",
];

function twoDigitsToWords(n: number): string {
	if (n < 20) return ONES[n];
	const t = Math.floor(n / 10);
	const o = n % 10;
	return o ? `${TENS[t]}-${ONES[o]}` : TENS[t];
}

function integerToIndianWords(num: number): string {
	if (num === 0) return "ZERO";
	const parts: string[] = [];

	const crore = Math.floor(num / 10_000_000);
	if (crore > 0) {
		parts.push(`${integerToIndianWords(crore)} CRORE`);
		num %= 10_000_000;
	}

	const lakh = Math.floor(num / 100_000);
	if (lakh > 0) {
		parts.push(`${twoDigitsToWords(lakh)} LAKH`);
		num %= 100_000;
	}

	const thousand = Math.floor(num / 1_000);
	if (thousand > 0) {
		parts.push(`${twoDigitsToWords(thousand)} THOUSAND`);
		num %= 1_000;
	}

	const hundred = Math.floor(num / 100);
	if (hundred > 0) {
		parts.push(`${ONES[hundred]} HUNDRED`);
		num %= 100;
	}

	if (num > 0) {
		parts.push(twoDigitsToWords(num));
	}

	return parts.join(" ");
}

export function amountInWordsInr(cents: number): string {
	const safe = Math.max(0, Math.round(Number(cents) || 0));
	const rupees = Math.floor(safe / 100);
	const paise = safe % 100;

	if (paise === 0) {
		return `${integerToIndianWords(rupees)} RUPEES ONLY`;
	}
	return `${integerToIndianWords(rupees)} RUPEES AND ${twoDigitsToWords(paise)} PAISE ONLY`;
}

const CODE128_PATTERNS = [
	"212222",
	"222122",
	"222221",
	"121223",
	"121322",
	"131222",
	"122213",
	"122312",
	"132212",
	"221213",
	"221312",
	"231212",
	"112232",
	"122132",
	"122231",
	"113222",
	"123122",
	"123221",
	"223211",
	"221132",
	"221231",
	"213212",
	"223112",
	"312131",
	"311222",
	"321122",
	"321221",
	"312212",
	"322112",
	"322211",
	"212123",
	"212321",
	"232121",
	"111323",
	"131123",
	"131321",
	"112313",
	"132113",
	"132311",
	"211313",
	"231113",
	"231311",
	"112133",
	"112331",
	"132131",
	"113123",
	"113321",
	"133121",
	"313121",
	"211331",
	"231131",
	"213113",
	"213311",
	"213131",
	"311123",
	"311321",
	"331121",
	"312113",
	"312311",
	"332111",
	"314111",
	"221411",
	"431111",
	"111224",
	"111422",
	"121124",
	"121421",
	"141122",
	"141221",
	"112214",
	"112412",
	"122114",
	"122411",
	"142112",
	"142211",
	"241211",
	"221114",
	"413111",
	"241112",
	"134111",
	"111242",
	"121142",
	"121241",
	"114212",
	"124112",
	"124211",
	"411212",
	"421112",
	"421211",
	"212141",
	"214121",
	"412121",
	"111143",
	"111341",
	"131141",
	"114113",
	"114311",
	"411113",
	"411311",
	"113141",
	"114131",
	"311141",
	"411131",
	"211412",
	"211214",
	"211232",
	"2331112",
];

export function encodeCode128Bars(value: string): {
	bars: Array<{ x: number; w: number }>;
	totalWidth: number;
} {
	const clean = value.replace(/[^\x20-\x7e]/g, "");
	const codes: number[] = [104];
	let checksum = 104;
	for (let i = 0; i < clean.length; i++) {
		const code = clean.charCodeAt(i) - 32;
		codes.push(code);
		checksum += code * (i + 1);
	}
	codes.push(checksum % 103);
	codes.push(106);

	const bars: Array<{ x: number; w: number }> = [];
	let x = 0;
	for (const code of codes) {
		const pattern = CODE128_PATTERNS[code] || "";
		for (let i = 0; i < pattern.length; i++) {
			const w = Number(pattern[i]);
			if (i % 2 === 0) bars.push({ x, w });
			x += w;
		}
	}
	return { bars, totalWidth: x };
}

export const INVOICE_SHEET_CSS = `
@page { size: A4; margin: 0; }
.him-inv-page {
	--rust: #832A1F;
	--cream: #F2E8D5;
	--ink: #1a1a1a;
	--mute: #6b6459;
	--line: #d9cfba;
	position: relative;
	width: 210mm;
	height: 297mm;
	margin: 0 auto;
	background: #ffffff;
	box-shadow: 0 0 12px rgba(0, 0, 0, .15);
	padding: 11mm 14mm 0 14mm;
	box-sizing: border-box;
	color: var(--ink);
	font-family: 'Archivo', sans-serif;
	font-size: 8.6pt;
	line-height: 1.45;
	-webkit-print-color-adjust: exact;
	print-color-adjust: exact;
}
.him-inv-page * { box-sizing: border-box; }
.him-inv-top { display: flex; justify-content: space-between; align-items: flex-start; }
.him-inv-top img { height: 19mm; width: auto; display: block; margin-top: -1mm; }
.him-inv-title { text-align: right; }
.him-inv-title h1 { font-family: 'Fraunces', serif; font-weight: 500; font-size: 27pt; letter-spacing: .06em; line-height: 1; margin: 0; color: var(--ink); }
.him-inv-title p { font-family: 'Space Mono', monospace; font-size: 6.6pt; letter-spacing: .16em; color: var(--rust); margin: 2.2mm 0 0; text-transform: uppercase; }
.him-inv-cols { display: flex; gap: 9mm; margin-top: 5mm; }
.him-inv-col { flex: 1; }
.him-inv-bar { background: var(--cream); border-top: .35mm solid var(--rust); padding: 2.1mm 3mm; font-family: 'Space Mono', monospace; font-size: 7pt; letter-spacing: .18em; font-weight: 700; color: var(--rust); text-transform: uppercase; }
.him-inv-rows { padding: 1mm 3mm 0; }
.him-inv-r { display: flex; padding: 1.3mm 0; border-bottom: .2mm solid var(--line); }
.him-inv-r:last-child { border-bottom: none; }
.him-inv-r b { flex: 0 0 33mm; font-weight: 600; font-size: 7.4pt; letter-spacing: .06em; text-transform: uppercase; }
.him-inv-r span { flex: 1; word-break: break-word; }
.him-inv-sold { margin-top: 4mm; }
.him-inv-sold .him-inv-rows { padding-top: 2.4mm; }
.him-inv-sold .nm { font-weight: 600; }
.him-inv-sec { margin-top: 5mm; }
.him-inv-table { width: 100%; border-collapse: collapse; margin-top: 1mm; }
.him-inv-table th { font-family: 'Space Mono', monospace; font-weight: 400; font-size: 6.2pt; letter-spacing: .1em; text-transform: uppercase; text-align: right; padding: 2.6mm 1.6mm; border-bottom: .3mm solid var(--ink); color: var(--mute); }
.him-inv-table td { text-align: right; padding: 3mm 1.6mm; border-bottom: .2mm solid var(--line); vertical-align: top; font-variant-numeric: tabular-nums; }
.him-inv-table th.l, .him-inv-table td.l { text-align: left; }
.him-inv-table td.desc .p { font-family: 'Fraunces', serif; font-size: 11pt; line-height: 1.2; }
.him-inv-table td.desc .s { font-size: 7pt; color: var(--mute); margin-top: .8mm; }
.him-inv-mid { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 6mm; }
.him-inv-codes { font-family: 'Space Mono', monospace; font-size: 7pt; letter-spacing: .14em; }
.him-inv-codes svg { display: block; margin-bottom: 1.6mm; }
.him-inv-codes .m { color: var(--mute); margin-top: 3mm; font-size: 6.4pt; line-height: 1.7; font-family: 'Archivo', sans-serif; letter-spacing: .02em; max-width: 78mm; }
.him-inv-tot { width: 88mm; }
.him-inv-tot .l { display: flex; justify-content: space-between; padding: 1.5mm 0; font-size: 8.2pt; }
.him-inv-tot .l.k { color: var(--mute); }
.him-inv-tot .grand { display: flex; justify-content: space-between; align-items: baseline; border-top: .4mm solid var(--ink); margin-top: 1.5mm; padding-top: 2.6mm; font-family: 'Fraunces', serif; font-size: 15pt; }
.him-inv-tot .grand b { font-weight: 500; }
.him-inv-words { font-family: 'Space Mono', monospace; font-size: 6.5pt; letter-spacing: .07em; text-transform: uppercase; text-align: right; margin: 1.4mm 0 4.5mm; color: var(--rust); }
.him-inv-tax { border-top: .2mm solid var(--line); padding-top: 2.2mm; }
.him-inv-tax .l b { font-weight: 600; }
.him-inv-sign { margin-top: 9mm; display: flex; justify-content: flex-end; }
.him-inv-sign div { width: 62mm; text-align: center; border-top: .2mm solid var(--ink); padding-top: 1.6mm; font-size: 7pt; color: var(--mute); }
.him-inv-sign div b { display: block; color: var(--ink); font-weight: 600; font-size: 7.4pt; letter-spacing: .03em; }
.him-inv-foot { position: absolute; left: 14mm; right: 14mm; bottom: 10mm; text-align: center; font-size: 6.6pt; line-height: 1.6; color: var(--mute); border-top: .2mm solid var(--line); padding-top: 2.4mm; }
.him-inv-foot .tag { font-family: 'Fraunces', serif; font-style: italic; font-size: 9pt; color: var(--rust); margin: .8mm 0; }
.him-inv-foot b { color: var(--ink); font-weight: 600; }
`;

export const INVOICE_PAGE_CSS = `
.inv-page {
	min-height: 100vh;
	background: #e9e4da;
	color: #1a1a1a;
	font-family: 'Archivo', sans-serif;
	padding: 24px 16px 48px;
}
.inv-toolbar {
	max-width: 210mm;
	margin: 0 auto 16px;
	display: flex;
	justify-content: space-between;
	align-items: center;
	gap: 16px;
	font-size: 13px;
}
.inv-toolbar a {
	color: #333333;
	text-decoration: none;
}
.inv-toolbar a:hover {
	text-decoration: underline;
}
.inv-email-bar {
	max-width: 210mm;
	margin: 0 auto 18px;
	background: #ffffff;
	border: 1px solid #d9cfba;
	padding: 14px 18px;
}
@media print {
	html, body {
		width: 210mm !important;
		height: 297mm !important;
		margin: 0 !important;
		padding: 0 !important;
		background: #ffffff !important;
	}
	.inv-page {
		min-height: 0;
		background: #ffffff;
		padding: 0;
	}
	.no-print {
		display: none !important;
	}
	.him-inv-page {
		box-shadow: none;
		margin: 0;
	}
}
`;

function escHtml(s: string): string {
	return s
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

export function buildInvoicePdfHtmlDocument(
	model: InvoiceDocumentModel,
): string {
	const {
		invoiceNumber,
		orderNumber,
		placedAtLabel,
		currency,
		subtotalCents,
		taxCents,
		totalCents,
		paymentId,
		paymentMethod,
		business,
		gst,
		billTo,
		items,
		logoSrc = INVOICE_LOGO_PATH,
	} = model;

	const gstRate = effectiveGstRatePercent(taxCents, subtotalCents) || 18;
	const halfRate = Math.round((gstRate / 2) * 10) / 10;
	const customerName = model.customerName || billTo[0] || "—";
	const customerEmail = model.customerEmail || "—";
	const customerPhone = model.customerPhone || "—";
	const addressLines = model.addressLines?.length
		? model.addressLines
		: billTo.slice(1);
	const addressHtml =
		addressLines.length > 0
			? addressLines.map((l) => escHtml(l)).join("<br />")
			: "—";
	const paymentMethodLabel = paymentMethod
		? `${paymentMethod} · ${formatInvoiceMoney(totalCents, currency)}`
		: `Online · ${formatInvoiceMoney(totalCents, currency)}`;
	const barcode = encodeCode128Bars(orderNumber);
	const barcodeSvg = `<svg viewBox="0 0 ${barcode.totalWidth} 36" style="width:49.84mm;height:11mm" preserveAspectRatio="none" role="img" aria-label="Barcode for order ${escHtml(orderNumber)}"><rect width="100%" height="100%" fill="#ffffff" />${barcode.bars.map((b) => `<rect x="${b.x}" y="3" width="${b.w}" height="30" fill="#1a1a1a" />`).join("")}</svg>`;

	const itemRowsHtml = items
		.map((item) => {
			const { lineIncl, lineTax, unitTaxable } = invoiceLineAmounts(
				item,
				taxCents,
				totalCents,
			);
			const rateLabel =
				gst.mode === "intra" ? `${halfRate}%+${halfRate}%` : `${gstRate}%`;
			return `<tr>
  <td class="l desc">
    <div class="p">${escHtml(item.name)}</div>
    <div class="s">Order #${escHtml(orderNumber)}</div>
  </td>
  <td>${escHtml(item.hsnCode || "—")}</td>
  <td>${escHtml(item.size || "—")}</td>
  <td>${item.qty}</td>
  <td>${escHtml(formatInvoiceMoney(unitTaxable, currency))}</td>
  <td>${escHtml(formatInvoiceMoney(0, currency))}</td>
  <td>${escHtml(rateLabel)}</td>
  <td>${escHtml(formatInvoiceMoney(lineTax, currency))}</td>
  <td>${escHtml(formatInvoiceMoney(lineIncl, currency))}</td>
</tr>`;
		})
		.join("\n");

	const taxRowsHtml =
		gst.mode === "intra"
			? `<div class="l"><b>CGST rate: ${halfRate}%</b><span>${escHtml(formatInvoiceMoney(gst.cgstCents, currency))}</span></div>
<div class="l"><b>SGST rate: ${halfRate}%</b><span>${escHtml(formatInvoiceMoney(gst.sgstCents, currency))}</span></div>`
			: `<div class="l"><b>IGST rate: ${gstRate}%</b><span>${escHtml(formatInvoiceMoney(gst.igstCents, currency))}</span></div>`;

	return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>HIM Tax Invoice ${escHtml(orderNumber)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600&family=Fraunces:ital,wght@0,400;0,500;1,400&family=Space+Mono:wght@400;700&display=swap" />
<style>
html, body { width: 210mm; height: 297mm; margin: 0; padding: 0; background: #ffffff; }
${INVOICE_SHEET_CSS}
.him-inv-page { box-shadow: none; margin: 0; }
</style>
</head>
<body>
<div class="him-inv-page">
  <div class="him-inv-top">
    <img src="${escHtml(logoSrc)}" alt="him" />
    <div class="him-inv-title">
      <h1>TAX INVOICE</h1>
      <p>Original for recipient</p>
    </div>
  </div>

  <div class="him-inv-cols">
    <div class="him-inv-col">
      <div class="him-inv-bar">Your details</div>
      <div class="him-inv-rows">
        <div class="him-inv-r"><b>Name</b><span>${escHtml(customerName)}</span></div>
        ${model.buyerCompanyName ? `<div class="him-inv-r"><b>Company</b><span>${escHtml(model.buyerCompanyName)}</span></div>` : ""}
        ${model.buyerGstin ? `<div class="him-inv-r"><b>GSTIN</b><span style="font-family:'Space Mono',monospace;font-size:7.6pt">${escHtml(model.buyerGstin)}</span></div>` : ""}
        <div class="him-inv-r"><b>Email</b><span>${escHtml(customerEmail)}</span></div>
        <div class="him-inv-r"><b>Phone</b><span>${escHtml(customerPhone)}</span></div>
        <div class="him-inv-r"><b>Delivery &amp; billing address</b><span>${addressHtml}</span></div>
        <div class="him-inv-r"><b>Payment method</b><span>${escHtml(paymentMethodLabel)}</span></div>
        <div class="him-inv-r"><b>Transaction ID</b><span style="font-family:'Space Mono',monospace;font-size:7.6pt">${escHtml(paymentId || "—")}</span></div>
        <div class="him-inv-r"><b>Delivery method</b><span>Standard delivery</span></div>
      </div>
    </div>

    <div class="him-inv-col">
      <div class="him-inv-bar">Order details</div>
      <div class="him-inv-rows">
        <div class="him-inv-r"><b>Invoice date</b><span>${escHtml(placedAtLabel)}</span></div>
        <div class="him-inv-r"><b>Invoice number</b><span style="font-family:'Space Mono',monospace;font-size:7.8pt">${escHtml(invoiceNumber)}</span></div>
        <div class="him-inv-r"><b>Order number</b><span style="font-family:'Space Mono',monospace;font-size:7.8pt">${escHtml(orderNumber)}</span></div>
        <div class="him-inv-r"><b>Order date</b><span>${escHtml(placedAtLabel)}</span></div>
        <div class="him-inv-r"><b>Place of supply</b><span>${escHtml(gst.placeOfSupply)} (${escHtml(gst.placeOfSupplyCode)})</span></div>
        <div class="him-inv-r"><b>Reverse charge</b><span>No</span></div>
      </div>

      <div class="him-inv-sold">
        <div class="him-inv-bar">Sold by</div>
        <div class="him-inv-rows">
          <div class="him-inv-r" style="display:block;padding-top:2.4mm">
            <span class="nm">${escHtml(business.legalName)}</span><br />
            First Floor, F-17, Royal Residency,<br />
            Sushant Lok Phase 2,<br />
            Gurugram, Haryana 122003, India<br />
            GSTIN : ${escHtml(business.gstin)}
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="him-inv-sec">
    <div class="him-inv-bar">Order summary</div>
    <table class="him-inv-table">
      <thead>
        <tr>
          <th class="l" style="width:30%">Desc.</th>
          <th>HSN code</th>
          <th>Size</th>
          <th>Qty.</th>
          <th>Unit price</th>
          <th>Discount</th>
          <th>${gst.mode === "intra" ? "CGST/SGST" : "IGST"}</th>
          <th>${gst.mode === "intra" ? "Tax amount" : "IGST amount"}</th>
          <th>Total price</th>
        </tr>
      </thead>
      <tbody>
        ${itemRowsHtml}
      </tbody>
    </table>
    <p style="font-size:6.6pt;color:var(--mute);margin-top:2mm">
      Unit price is the taxable value, exclusive of GST. Total price is inclusive of ${gst.mode === "intra" ? `${gstRate}% GST (${halfRate}% CGST + ${halfRate}% SGST)` : `${gstRate}% IGST`}.
    </p>
  </div>

  <div class="him-inv-mid">
    <div class="him-inv-codes">
      ${barcodeSvg}
      <div>${escHtml(orderNumber)}</div>
      <div class="m">
        Returns &amp; exchanges: ready-to-wear and made-to-measure pieces follow different terms. Full details on our policy page at thehim.in.
      </div>
    </div>

    <div class="him-inv-tot">
      <div class="l k"><span>Products total (incl. GST)</span><span>${escHtml(formatInvoiceMoney(totalCents, currency))}</span></div>
      <div class="l k"><span>Discounts</span><span>–${escHtml(formatInvoiceMoney(0, currency))}</span></div>
      <div class="l k"><span>Delivery</span><span>FREE</span></div>
      <div class="grand"><span>TOTAL</span><b>${escHtml(formatInvoiceMoney(totalCents, currency))}</b></div>
      <div class="him-inv-words">${escHtml(amountInWordsInr(totalCents))}</div>
      <div class="him-inv-tax">
        <div class="l"><b>Excluding GST</b><span>${escHtml(formatInvoiceMoney(subtotalCents, currency))}</span></div>
        ${taxRowsHtml}
      </div>
    </div>
  </div>

  <div class="him-inv-sign">
    <div>
      <b>For ${escHtml(business.legalName)}</b>
      Authorised signatory
    </div>
  </div>

  <div class="him-inv-foot">
    This is a computer-generated tax invoice. Questions? Reply to your order email or write to wegotyou@thehim.in.
    <div class="tag">It’s just him.</div>
    HIM never asks for payment through links on WhatsApp, SMS or email. Pay only on <b>thehim.in</b>, and disregard any unusual payment request.<br />
    <b>${escHtml(business.legalName)}</b> · First Floor, F-17, Royal Residency, Sushant Lok Phase 2, Gurugram, Haryana 122003 · GSTIN: ${escHtml(business.gstin)} · thehim.in
  </div>
</div>
</body>
</html>`;
}
