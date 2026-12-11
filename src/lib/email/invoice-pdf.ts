import { promises as fs } from "fs";
import path from "path";
import chromium from "@sparticuz/chromium";
import puppeteer, { type Browser } from "puppeteer-core";
import { getBusinessProfile, splitGstForPlaceOfSupply } from "@/lib/business";
import {
	buildInvoicePdfHtmlDocument,
	formatInvoiceDate,
	formatInvoiceNumber,
	INVOICE_LOGO_PATH,
	type InvoiceDocumentModel,
} from "@/lib/invoice-document";
import type { OrderEmailData } from "@/lib/email/order-confirmation";

export type InvoicePdfData = OrderEmailData & {
	/** Buyer state from address_snapshot — drives CGST+SGST vs IGST. */
	buyerState: string | null;
};

async function invoiceLogoDataUri(): Promise<string | undefined> {
	const rel = INVOICE_LOGO_PATH.replace(/^\/+/, "");
	try {
		const buf = await fs.readFile(path.join(process.cwd(), "public", rel));
		return `data:image/png;base64,${buf.toString("base64")}`;
	} catch {
		return undefined;
	}
}

async function toDocumentModel(
	data: InvoicePdfData,
): Promise<InvoiceDocumentModel> {
	const business = getBusinessProfile();
	const gst = splitGstForPlaceOfSupply(
		data.taxCents,
		data.buyerState,
		business,
	);
	const billTo = [
		data.customerName,
		...data.addressLines,
		data.customerEmail,
		data.customerPhone,
	].filter((line) => Boolean(line && String(line).trim()));

	return {
		invoiceNumber: data.orderId
			? formatInvoiceNumber(data.orderId, data.placedAt)
			: `INV-${data.orderNumber}`,
		orderNumber: data.orderNumber,
		placedAtLabel: formatInvoiceDate(data.placedAt),
		currency: data.currency,
		subtotalCents: data.subtotalCents,
		taxCents: data.taxCents,
		totalCents: data.totalCents,
		paymentId: data.paymentId || null,
		customerName: data.customerName,
		customerEmail: data.customerEmail,
		customerPhone: data.customerPhone,
		buyerGstin: data.buyerGstin ?? null,
		buyerCompanyName: data.buyerCompanyName ?? null,
		addressLines: data.addressLines,
		business,
		gst,
		billTo,
		logoSrc: (await invoiceLogoDataUri()) || INVOICE_LOGO_PATH,
		items: data.items.map((item) => ({
			name: item.name,
			hsnCode: item.hsnCode ?? null,
			size: item.size,
			color: item.color,
			qty: item.qty,
			unitPriceCents: item.unitPriceCents,
		})),
	};
}

const LINUX_CHROME_PATHS = [
	"/usr/bin/google-chrome-stable",
	"/usr/bin/google-chrome",
	"/usr/bin/chromium",
	"/usr/bin/chromium-browser",
];

function localChromePath(): string | null {
	if (process.platform === "darwin") {
		return "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
	}
	if (process.platform === "win32") {
		return "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
	}
	return null;
}

async function firstExistingPath(paths: string[]): Promise<string | null> {
	for (const candidate of paths) {
		try {
			await fs.access(candidate);
			return candidate;
		} catch {
			// continue
		}
	}
	return null;
}

async function launchBrowser(): Promise<Browser> {
	const envPath = process.env.PUPPETEER_EXECUTABLE_PATH?.trim();
	const useServerlessChromium =
		Boolean(process.env.VERCEL) ||
		Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);

	if (useServerlessChromium) {
		return puppeteer.launch({
			args: chromium.args,
			defaultViewport: {
				width: 1200,
				height: 1600,
				deviceScaleFactor: 1,
			},
			executablePath: envPath || (await chromium.executablePath()),
			headless: true,
		});
	}

	if (process.platform === "linux") {
		const systemChrome =
			envPath || (await firstExistingPath(LINUX_CHROME_PATHS));
		if (systemChrome) {
			return puppeteer.launch({
				args: [
					"--no-sandbox",
					"--disable-setuid-sandbox",
					"--disable-dev-shm-usage",
					"--disable-gpu",
				],
				defaultViewport: { width: 1200, height: 1600, deviceScaleFactor: 1 },
				executablePath: systemChrome,
				headless: true,
				timeout: 60_000,
			});
		}

		return puppeteer.launch({
			args: chromium.args,
			defaultViewport: {
				width: 1200,
				height: 1600,
				deviceScaleFactor: 1,
			},
			executablePath: await chromium.executablePath(),
			headless: true,
			timeout: 60_000,
		});
	}

	const executablePath = envPath || localChromePath() || undefined;
	return puppeteer.launch({
		args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"],
		defaultViewport: { width: 1200, height: 1600, deviceScaleFactor: 1 },
		executablePath,
		channel: executablePath ? undefined : "chrome",
		headless: true,
		timeout: 60_000,
	});
}

/**
 * Build a tax-invoice PDF that matches the browser invoice page.
 * Renders shared invoice HTML via Chromium (no react-dom/server).
 */
export async function buildInvoicePdf(data: InvoicePdfData): Promise<Buffer> {
	const model = await toDocumentModel(data);
	const html = buildInvoicePdfHtmlDocument(model);

	let browser: Browser | null = null;
	try {
		browser = await launchBrowser();
		const page = await browser.newPage();
		await page.setContent(html, { waitUntil: "load", timeout: 20_000 });
		await page
			.evaluate(() =>
				"fonts" in document ? document.fonts.ready : Promise.resolve(),
			)
			.catch(() => undefined);
		const pdf = await page.pdf({
			format: "A4",
			printBackground: true,
			preferCSSPageSize: true,
			margin: {
				top: "0",
				right: "0",
				bottom: "0",
				left: "0",
			},
		});
		return Buffer.from(pdf);
	} finally {
		if (browser) {
			await browser.close().catch(() => undefined);
		}
	}
}
