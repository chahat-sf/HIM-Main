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
.inv-sheet {
	max-width: 820px;
	margin: 0 auto;
	background: #ffffff;
	color: #111111;
	padding: 40px 44px;
	border: 1px solid #e5e5e5;
	box-sizing: border-box;
	font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
}
.inv-head {
	display: flex;
	justify-content: space-between;
	align-items: flex-start;
	gap: 24px;
	padding-bottom: 24px;
	border-bottom: 1px solid #e5e5e5;
}
.inv-logo {
	height: 36px;
	width: auto;
	display: block;
}
.inv-head-right {
	text-align: right;
}
.inv-title {
	margin: 0;
	font-size: 20px;
	font-weight: 600;
	letter-spacing: 0.06em;
	color: #111111;
}
.inv-subtitle {
	margin: 4px 0 0;
	font-size: 9px;
	font-weight: 500;
	letter-spacing: 0.28em;
	text-transform: uppercase;
	color: #666666;
}
.inv-top-grid {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 36px;
	padding: 26px 0;
	border-bottom: 1px solid #e5e5e5;
	font-size: 11px;
	line-height: 1.55;
}
.inv-sec-label {
	margin: 0 0 12px;
	font-size: 10px;
	font-weight: 600;
	letter-spacing: 0.25em;
	text-transform: uppercase;
	color: #666666;
}
.inv-dl {
	display: grid;
	grid-template-columns: 118px 1fr;
	gap: 7px 12px;
	margin: 0;
}
.inv-dl dt {
	font-size: 9.5px;
	font-weight: 600;
	letter-spacing: 0.08em;
	text-transform: uppercase;
	color: #666666;
}
.inv-dl dd {
	margin: 0;
	color: #222222;
}
.inv-mono {
	font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}
.inv-sold-by {
	margin-top: 20px;
	padding-top: 18px;
	border-top: 1px solid #e5e5e5;
}
.inv-sold-by p {
	margin: 0 0 4px;
	color: #333333;
}
.inv-summary {
	padding: 26px 0;
	border-bottom: 1px solid #e5e5e5;
}
.inv-table {
	width: 100%;
	border-collapse: collapse;
	font-size: 10.5px;
}
.inv-table th {
	padding: 9px 6px;
	border-top: 1px solid #cccccc;
	border-bottom: 1px solid #cccccc;
	font-size: 9px;
	font-weight: 600;
	letter-spacing: 0.08em;
	text-transform: uppercase;
	color: #666666;
	text-align: left;
}
.inv-table td {
	padding: 12px 6px;
	border-bottom: 1px solid #eeeeee;
	vertical-align: top;
}
.inv-table .num {
	text-align: right;
	white-space: nowrap;
}
.inv-item-sub {
	margin: 2px 0 0;
	font-size: 9.5px;
	color: #666666;
}
.inv-table-note {
	margin: 10px 0 0;
	font-size: 9.5px;
	color: #666666;
}
.inv-bottom-grid {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 36px;
	padding: 26px 0;
	border-bottom: 1px solid #e5e5e5;
}
.inv-spaced-order {
	margin: 0;
	font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
	font-size: 11.5px;
	letter-spacing: 0.22em;
	font-weight: 500;
	color: #222222;
}
.inv-returns {
	margin: 12px 0 0;
	font-size: 10px;
	line-height: 1.55;
	color: #666666;
	max-width: 280px;
}
.inv-totals {
	font-size: 11px;
}
.inv-totals-row {
	display: flex;
	justify-content: space-between;
	gap: 12px;
	margin-bottom: 6px;
	color: #333333;
}
.inv-grand-row {
	display: flex;
	justify-content: space-between;
	align-items: baseline;
	margin-top: 10px;
	padding-top: 10px;
	border-top: 1.5px solid #111111;
	font-weight: 700;
	color: #111111;
}
.inv-words {
	margin: 8px 0 0;
	font-size: 9px;
	font-weight: 600;
	letter-spacing: 0.06em;
	text-transform: uppercase;
	color: #555555;
	text-align: right;
}
.inv-gst-sub {
	margin-top: 14px;
	padding-top: 10px;
	border-top: 1px solid #e5e5e5;
	font-size: 10.5px;
	color: #555555;
}
.inv-sign {
	margin-top: 28px;
	text-align: right;
}
.inv-sign p {
	margin: 0;
}
.inv-foot {
	padding-top: 22px;
	text-align: center;
	font-size: 9.5px;
	color: #666666;
	line-height: 1.6;
}
.inv-foot p {
	margin: 0 0 8px;
}
.inv-foot-tagline {
	font-family: Georgia, serif;
	font-style: italic;
	font-size: 12px;
	color: #333333;
}
.inv-foot-bar {
	margin-top: 10px !important;
	padding-top: 10px;
	border-top: 1px solid #e5e5e5;
	font-size: 9px;
	color: #888888;
}
`;

export const INVOICE_PAGE_CSS = `
.inv-page {
	min-height: 100vh;
	background: #f3f1ee;
	color: #111111;
	font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
	padding: 24px 16px 48px;
}
.inv-toolbar {
	max-width: 820px;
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
	max-width: 820px;
	margin: 0 auto 18px;
	background: #ffffff;
	border: 1px solid #e5e5e5;
	padding: 14px 18px;
}
@media print {
	.inv-page {
		background: #ffffff;
		padding: 0;
	}
	.no-print {
		display: none !important;
	}
	.inv-sheet {
		border: none;
		padding: 20px;
		max-width: 100%;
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

	const gstRate = effectiveGstRatePercent(taxCents, subtotalCents);
	const halfRate = Math.round((gstRate / 2) * 10) / 10;
	const customerName = model.customerName || billTo[0] || "—";
	const customerEmail = model.customerEmail || "—";
	const customerPhone = model.customerPhone || "—";
	const addressHtml = (
		model.addressLines?.length ? model.addressLines : billTo.slice(1)
	)
		.map((l) => `<div>${escHtml(l)}</div>`)
		.join("");
	const paymentMethodLabel = paymentMethod
		? `${paymentMethod} · ${formatInvoiceMoney(totalCents, currency)}`
		: `Online · ${formatInvoiceMoney(totalCents, currency)}`;
	const spacedOrderNumber = orderNumber.split("").join(" ");
	const barcode = encodeCode128Bars(orderNumber);
	const barcodeSvg = `<svg viewBox="0 0 ${barcode.totalWidth} 44" width="240" height="42" preserveAspectRatio="none" style="display:block;margin-bottom:6px">${barcode.bars.map((b) => `<rect x="${b.x}" y="0" width="${b.w}" height="44" fill="#111111"/>`).join("")}</svg>`;

	const itemRowsHtml = items
		.map((item) => {
			const { lineIncl, lineTax, unitTaxable } = invoiceLineAmounts(
				item,
				taxCents,
				totalCents,
			);
			const rateLabel =
				gst.mode === "intra" ? `${halfRate}% + ${halfRate}%` : `${gstRate}%`;
			return `<tr>
  <td>
    <strong>${escHtml(item.name)}</strong>
    <div class="inv-item-sub">Order #${escHtml(orderNumber)}</div>
  </td>
  <td class="inv-mono">${escHtml(item.hsnCode || "—")}</td>
  <td>${escHtml(item.size || "—")}</td>
  <td class="num">${item.qty}</td>
  <td class="num">${escHtml(formatInvoiceMoney(unitTaxable, currency))}</td>
  <td class="num">${escHtml(formatInvoiceMoney(0, currency))}</td>
  <td class="num">${escHtml(rateLabel)}</td>
  <td class="num">${escHtml(formatInvoiceMoney(lineTax, currency))}</td>
  <td class="num"><strong>${escHtml(formatInvoiceMoney(lineIncl, currency))}</strong></td>
</tr>`;
		})
		.join("\n");

	const taxRowsHtml =
		gst.mode === "intra"
			? `<div class="inv-totals-row"><span>CGST rate: ${halfRate}%</span><span>${escHtml(formatInvoiceMoney(gst.cgstCents, currency))}</span></div>
<div class="inv-totals-row"><span>SGST rate: ${halfRate}%</span><span>${escHtml(formatInvoiceMoney(gst.sgstCents, currency))}</span></div>`
			: `<div class="inv-totals-row"><span>IGST rate: ${gstRate}%</span><span>${escHtml(formatInvoiceMoney(gst.igstCents, currency))}</span></div>`;

	return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>HIM Tax Invoice ${escHtml(orderNumber)}</title>
<style>
@page { size: A4; margin: 12mm; }
html, body { margin: 0; padding: 0; background: #ffffff; color: #111111; }
${INVOICE_SHEET_CSS}
.inv-sheet { border: none; padding: 0; max-width: 100%; }
</style>
</head>
<body>
<article class="inv-sheet">
  <header class="inv-head">
    <div><img src="${escHtml(logoSrc)}" alt="HIM" class="inv-logo" /></div>
    <div class="inv-head-right">
      <h1 class="inv-title">TAX INVOICE</h1>
      <p class="inv-subtitle">ORIGINAL FOR RECIPIENT</p>
    </div>
  </header>

  <section class="inv-top-grid">
    <div>
      <h2 class="inv-sec-label">YOUR DETAILS</h2>
      <dl class="inv-dl">
        <dt>NAME</dt><dd><strong>${escHtml(customerName)}</strong></dd>
        ${model.buyerCompanyName ? `<dt>COMPANY</dt><dd>${escHtml(model.buyerCompanyName)}</dd>` : ""}
        ${model.buyerGstin ? `<dt>GSTIN</dt><dd class="inv-mono">${escHtml(model.buyerGstin)}</dd>` : ""}
        <dt>EMAIL</dt><dd>${escHtml(customerEmail)}</dd>
        <dt>PHONE</dt><dd>${escHtml(customerPhone)}</dd>
        <dt>DELIVERY &amp; BILLING ADDRESS</dt><dd>${addressHtml || "—"}</dd>
        <dt>PAYMENT METHOD</dt><dd>${escHtml(paymentMethodLabel)}</dd>
        <dt>TRANSACTION ID</dt><dd class="inv-mono">${escHtml(paymentId || "—")}</dd>
        <dt>DELIVERY METHOD</dt><dd>Standard delivery</dd>
      </dl>
    </div>
    <div>
      <h2 class="inv-sec-label">ORDER DETAILS</h2>
      <dl class="inv-dl">
        <dt>INVOICE DATE</dt><dd>${escHtml(placedAtLabel)}</dd>
        <dt>INVOICE NUMBER</dt><dd class="inv-mono"><strong>${escHtml(invoiceNumber)}</strong></dd>
        <dt>ORDER NUMBER</dt><dd class="inv-mono">${escHtml(orderNumber)}</dd>
        <dt>ORDER DATE</dt><dd>${escHtml(placedAtLabel)}</dd>
        <dt>PLACE OF SUPPLY</dt><dd>${escHtml(gst.placeOfSupply)} (${escHtml(gst.placeOfSupplyCode)})</dd>
        <dt>REVERSE CHARGE</dt><dd>No</dd>
      </dl>
      <div class="inv-sold-by">
        <h2 class="inv-sec-label">SOLD BY</h2>
        <p><strong>${escHtml(business.legalName)}</strong></p>
        <p>First Floor, F-17, Royal Residency,<br/>Sushant Lok Phase 2,<br/>Gurugram, Haryana 122003, India</p>
        <p>GSTIN : <span class="inv-mono">${escHtml(business.gstin)}</span></p>
      </div>
    </div>
  </section>

  <section class="inv-summary">
    <h2 class="inv-sec-label">ORDER SUMMARY</h2>
    <table class="inv-table">
      <thead>
        <tr>
          <th>DESC.</th>
          <th>HSN CODE</th>
          <th>SIZE</th>
          <th class="num">QTY.</th>
          <th class="num">UNIT PRICE</th>
          <th class="num">DISCOUNT</th>
          <th class="num">${gst.mode === "intra" ? "CGST/SGST" : "IGST"}</th>
          <th class="num">${gst.mode === "intra" ? "TAX AMOUNT" : "IGST AMOUNT"}</th>
          <th class="num">TOTAL PRICE</th>
        </tr>
      </thead>
      <tbody>
        ${itemRowsHtml}
      </tbody>
    </table>
    <p class="inv-table-note">Unit price is the taxable value, exclusive of GST. Total price is inclusive of ${gst.mode === "intra" ? `${gstRate}% GST (${halfRate}% CGST + ${halfRate}% SGST)` : `${gstRate}% IGST`}.</p>
  </section>

  <section class="inv-bottom-grid">
    <div>
      ${barcodeSvg}
      <p class="inv-spaced-order">${escHtml(spacedOrderNumber)}</p>
      <p class="inv-returns">Returns &amp; exchanges: ready-to-wear and made-to-measure pieces follow different terms. Full details on our policy page at thehim.in.</p>
    </div>
    <div class="inv-totals">
      <div class="inv-totals-row"><span>Products total (incl. GST)</span><span>${escHtml(formatInvoiceMoney(totalCents, currency))}</span></div>
      <div class="inv-totals-row"><span>Discounts</span><span>–${escHtml(formatInvoiceMoney(0, currency))}</span></div>
      <div class="inv-totals-row"><span>Delivery</span><span><strong>FREE</strong></span></div>
      <div class="inv-grand-row"><span>TOTAL</span><span style="font-size:15px">${escHtml(formatInvoiceMoney(totalCents, currency))}</span></div>
      <p class="inv-words">${escHtml(amountInWordsInr(totalCents))}</p>
      <div class="inv-gst-sub">
        <div class="inv-totals-row"><span>Excluding GST</span><span>${escHtml(formatInvoiceMoney(subtotalCents, currency))}</span></div>
        ${taxRowsHtml}
      </div>
      <div class="inv-sign">
        <p><strong>For ${escHtml(business.legalName)}</strong></p>
        <p style="margin-top:20px;color:#666">Authorised signatory</p>
      </div>
    </div>
  </section>

  <footer class="inv-foot">
    <p>This is a computer-generated tax invoice. Questions? Reply to your order email or write to wegotyou@thehim.in.</p>
    <p class="inv-foot-tagline">It’s just him.</p>
    <p>HIM never asks for payment through links on WhatsApp, SMS or email. Pay only on thehim.in, and disregard any unusual payment request.</p>
    <p class="inv-foot-bar">${escHtml(business.legalName)} · First Floor, F-17, Royal Residency, Sushant Lok Phase 2, Gurugram, Haryana 122003 · GSTIN: ${escHtml(business.gstin)} · thehim.in</p>
  </footer>
</article>
</body>
</html>`;
}
