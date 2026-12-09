import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { getOrderConfirmation } from "@/lib/orders";
import { buildLoginHref } from "@/lib/auth-redirect";
import {
	getBusinessProfile,
	splitGstForPlaceOfSupply,
} from "@/lib/business";
import {
	formatInvoiceDate,
	formatInvoiceNumber,
	INVOICE_PAGE_CSS,
	INVOICE_SHEET_CSS,
} from "@/lib/invoice-document";
import TaxInvoiceDocument from "@/components/invoice/TaxInvoiceDocument";
import SendInvoiceEmail from "@/components/checkout/SendInvoiceEmail";
import InvoicePrintButton from "./InvoicePrintButton";

export async function generateMetadata({
	params,
}: PageProps): Promise<Metadata> {
	const { orderNumber: raw } = await params;
	const orderNumber = decodeURIComponent(raw || "").trim();
	return {
		title: orderNumber ? `HIM Tax Invoice ${orderNumber}` : "HIM Tax Invoice",
		robots: { index: false, follow: false },
	};
}

type PageProps = {
	params: Promise<{ orderNumber: string }>;
};

export default async function OrderInvoicePage({ params }: PageProps) {
	const user = await getSessionUser();
	const { orderNumber: raw } = await params;
	const orderNumber = decodeURIComponent(raw || "").trim();

	if (!user) {
		redirect(
			buildLoginHref(
				`/account/orders/${encodeURIComponent(orderNumber)}/invoice`,
			),
		);
	}

	if (!orderNumber) notFound();

	const order = await getOrderConfirmation(user.id, orderNumber);
	if (!order || order.paymentStatus !== "paid") {
		notFound();
	}

	const business = getBusinessProfile();
	const a = order.address;
	const buyerState = a?.state || null;
	const gst = splitGstForPlaceOfSupply(order.taxCents, buyerState, business);
	const invoiceNumber = formatInvoiceNumber(order.orderId, order.placedAt);

	const addressLines = [
		a?.line1,
		a?.line2,
		[a?.postalCode, a?.city, a?.state]
			.filter(Boolean)
			.join(" ")
			.replace(/^(\d+)\s+([^,]+)\s+(.+)$/, "$1 $2, $3"),
		a?.country || "India",
	].filter((line): line is string => Boolean(line && String(line).trim()));

	const billTo = [
		order.customerName || a?.fullName,
		...addressLines,
		order.customerEmail,
		order.customerPhone,
	].filter((line): line is string => Boolean(line && String(line).trim()));

	return (
		<main className="inv-page">
			<div className="inv-toolbar no-print">
				<Link
					href={`/checkout/success?order=${encodeURIComponent(order.orderNumber)}`}
				>
					← Back to confirmation
				</Link>
				<InvoicePrintButton />
			</div>

			<div className="inv-email-bar no-print">
				<SendInvoiceEmail
					orderNumber={order.orderNumber}
					registeredEmail={order.customerEmail || user.email || ""}
					variant="light"
				/>
			</div>

			<TaxInvoiceDocument
				model={{
					invoiceNumber,
					orderNumber: order.orderNumber,
					placedAtLabel: formatInvoiceDate(order.placedAt),
					currency: order.currency,
					subtotalCents: order.subtotalCents,
					taxCents: order.taxCents,
					totalCents: order.totalCents,
					paymentId: order.paymentId,
					customerName: order.customerName || a?.fullName || undefined,
					customerEmail: order.customerEmail || undefined,
					customerPhone: order.customerPhone || undefined,
					buyerGstin: order.buyerGstin,
					buyerCompanyName: order.buyerCompanyName,
					addressLines,
					business,
					gst,
					billTo,
					items: order.items.map((item) => ({
						name: item.name,
						hsnCode: item.hsnCode,
						size: item.size,
						color: item.color,
						qty: item.qty,
						unitPriceCents: item.unitPriceCents,
					})),
				}}
			/>

			<style>{`
				${INVOICE_PAGE_CSS}
				${INVOICE_SHEET_CSS}
				.inv-email-bar :global(.sie) {
					margin-top: 12px;
					padding-top: 0;
					border-top: none;
				}
			`}</style>
		</main>
	);
}
