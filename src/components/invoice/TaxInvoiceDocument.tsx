import {
	amountInWordsInr,
	effectiveGstRatePercent,
	encodeCode128Bars,
	formatInvoiceMoney,
	INVOICE_LOGO_PATH,
	invoiceLineAmounts,
	type InvoiceDocumentModel,
} from "@/lib/invoice-document";

export default function TaxInvoiceDocument({
	model,
}: {
	model: InvoiceDocumentModel;
}) {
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
	const addressLines = model.addressLines?.length
		? model.addressLines
		: billTo.slice(1);
	const paymentMethodLabel = paymentMethod
		? `${paymentMethod} · ${formatInvoiceMoney(totalCents, currency)}`
		: `Online · ${formatInvoiceMoney(totalCents, currency)}`;
	const spacedOrderNumber = orderNumber.split("").join(" ");
	const barcode = encodeCode128Bars(orderNumber);

	return (
		<article className="inv-sheet">
			<header className="inv-head">
				<div>
					{/* eslint-disable-next-line @next/next/no-img-element */}
					<img src={logoSrc} alt="HIM" className="inv-logo" />
				</div>
				<div className="inv-head-right">
					<h1 className="inv-title">TAX INVOICE</h1>
					<p className="inv-subtitle">ORIGINAL FOR RECIPIENT</p>
				</div>
			</header>

			<section className="inv-top-grid">
				<div>
					<h2 className="inv-sec-label">YOUR DETAILS</h2>
					<dl className="inv-dl">
						<dt>NAME</dt>
						<dd>
							<strong>{customerName}</strong>
						</dd>
						{model.buyerCompanyName && (
							<>
								<dt>COMPANY</dt>
								<dd>{model.buyerCompanyName}</dd>
							</>
						)}
						{model.buyerGstin && (
							<>
								<dt>GSTIN</dt>
								<dd className="inv-mono">{model.buyerGstin}</dd>
							</>
						)}
						<dt>EMAIL</dt>
						<dd>{customerEmail}</dd>
						<dt>PHONE</dt>
						<dd>{customerPhone}</dd>
						<dt>DELIVERY &amp; BILLING ADDRESS</dt>
						<dd>
							{addressLines.length > 0
								? addressLines.map((line, i) => (
									<div key={`${line}-${i}`}>{line}</div>
								))
								: "—"}
						</dd>
						<dt>PAYMENT METHOD</dt>
						<dd>{paymentMethodLabel}</dd>
						<dt>TRANSACTION ID</dt>
						<dd className="inv-mono">{paymentId || "—"}</dd>
						<dt>DELIVERY METHOD</dt>
						<dd>Standard delivery</dd>
					</dl>
				</div>

				<div>
					<h2 className="inv-sec-label">ORDER DETAILS</h2>
					<dl className="inv-dl">
						<dt>INVOICE DATE</dt>
						<dd>{placedAtLabel}</dd>
						<dt>INVOICE NUMBER</dt>
						<dd className="inv-mono">
							<strong>{invoiceNumber}</strong>
						</dd>
						<dt>ORDER NUMBER</dt>
						<dd className="inv-mono">{orderNumber}</dd>
						<dt>ORDER DATE</dt>
						<dd>{placedAtLabel}</dd>
						<dt>PLACE OF SUPPLY</dt>
						<dd>
							{gst.placeOfSupply} ({gst.placeOfSupplyCode})
						</dd>
						<dt>REVERSE CHARGE</dt>
						<dd>No</dd>
					</dl>

					<div className="inv-sold-by">
						<h2 className="inv-sec-label">SOLD BY</h2>
						<p>
							<strong>{business.legalName}</strong>
						</p>
						<p>
							First Floor, F-17, Royal Residency,
							<br />
							Sushant Lok Phase 2,
							<br />
							Gurugram, Haryana 122003, India
						</p>
						<p>
							GSTIN : <span className="inv-mono">{business.gstin}</span>
						</p>
					</div>
				</div>
			</section>

			<section className="inv-summary">
				<h2 className="inv-sec-label">ORDER SUMMARY</h2>
				<table className="inv-table">
					<thead>
						<tr>
							<th>DESC.</th>
							<th>HSN CODE</th>
							<th>SIZE</th>
							<th className="num">QTY.</th>
							<th className="num">UNIT PRICE</th>
							<th className="num">DISCOUNT</th>
							<th className="num">
								{gst.mode === "intra" ? "CGST/SGST" : "IGST"}
							</th>
							<th className="num">
								{gst.mode === "intra" ? "TAX AMOUNT" : "IGST AMOUNT"}
							</th>
							<th className="num">TOTAL PRICE</th>
						</tr>
					</thead>
					<tbody>
						{items.map((item, index) => {
							const { lineIncl, lineTax, unitTaxable } = invoiceLineAmounts(
								item,
								taxCents,
								totalCents,
							);
							return (
								<tr key={`${item.name}-${index}`}>
									<td>
										<strong>{item.name}</strong>
										<div className="inv-item-sub">Order #{orderNumber}</div>
									</td>
									<td className="inv-mono">{item.hsnCode || "—"}</td>
									<td>{item.size || "—"}</td>
									<td className="num">{item.qty}</td>
									<td className="num">
										{formatInvoiceMoney(unitTaxable, currency)}
									</td>
									<td className="num">{formatInvoiceMoney(0, currency)}</td>
									<td className="num">
										{gst.mode === "intra"
											? `${halfRate}% + ${halfRate}%`
											: `${gstRate}%`}
									</td>
									<td className="num">
										{formatInvoiceMoney(lineTax, currency)}
									</td>
									<td className="num">
										<strong>{formatInvoiceMoney(lineIncl, currency)}</strong>
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
				<p className="inv-table-note">
					Unit price is the taxable value, exclusive of GST. Total price is
					inclusive of{" "}
					{gst.mode === "intra"
						? `${gstRate}% GST (${halfRate}% CGST + ${halfRate}% SGST)`
						: `${gstRate}% IGST`}
					.
				</p>
			</section>

			<section className="inv-bottom-grid">
				<div>
					<svg
						viewBox={`0 0 ${barcode.totalWidth} 44`}
						width={240}
						height={42}
						preserveAspectRatio="none"
						role="img"
						aria-label={`Barcode for order ${orderNumber}`}
						style={{ display: "block", marginBottom: "6px" }}
					>
						{barcode.bars.map((bar, i) => (
							<rect
								key={i}
								x={bar.x}
								y={0}
								width={bar.w}
								height={44}
								fill="#111111"
							/>
						))}
					</svg>
					<p className="inv-spaced-order">{spacedOrderNumber}</p>
					<p className="inv-returns">
						Returns &amp; exchanges: ready-to-wear and made-to-measure pieces
						follow different terms. Full details on our policy page at
						thehim.in.
					</p>
				</div>

				<div className="inv-totals">
					<div className="inv-totals-row">
						<span>Products total (incl. GST)</span>
						<span>{formatInvoiceMoney(totalCents, currency)}</span>
					</div>
					<div className="inv-totals-row">
						<span>Discounts</span>
						<span>–{formatInvoiceMoney(0, currency)}</span>
					</div>
					<div className="inv-totals-row">
						<span>Delivery</span>
						<span>
							<strong>FREE</strong>
						</span>
					</div>
					<div className="inv-grand-row">
						<span>TOTAL</span>
						<span style={{ fontSize: "15px" }}>
							{formatInvoiceMoney(totalCents, currency)}
						</span>
					</div>
					<p className="inv-words">{amountInWordsInr(totalCents)}</p>

					<div className="inv-gst-sub">
						<div className="inv-totals-row">
							<span>Excluding GST</span>
							<span>{formatInvoiceMoney(subtotalCents, currency)}</span>
						</div>
						{gst.mode === "intra" ? (
							<>
								<div className="inv-totals-row">
									<span>CGST rate: {halfRate}%</span>
									<span>{formatInvoiceMoney(gst.cgstCents, currency)}</span>
								</div>
								<div className="inv-totals-row">
									<span>SGST rate: {halfRate}%</span>
									<span>{formatInvoiceMoney(gst.sgstCents, currency)}</span>
								</div>
							</>
						) : (
							<div className="inv-totals-row">
								<span>IGST rate: {gstRate}%</span>
								<span>{formatInvoiceMoney(gst.igstCents, currency)}</span>
							</div>
						)}
					</div>

					<div className="inv-sign">
						<p>
							<strong>For {business.legalName}</strong>
						</p>
						<p style={{ marginTop: "20px", color: "#666" }}>
							Authorised signatory
						</p>
					</div>
				</div>
			</section>

			<footer className="inv-foot">
				<p>
					This is a computer-generated tax invoice. Questions? Reply to your
					order email or write to wegotyou@thehim.in.
				</p>
				<p className="inv-foot-tagline">It’s just him.</p>
				<p>
					HIM never asks for payment through links on WhatsApp, SMS or email.
					Pay only on thehim.in, and disregard any unusual payment request.
				</p>
				<p className="inv-foot-bar">
					{business.legalName} · First Floor, F-17, Royal Residency, Sushant Lok
					Phase 2, Gurugram, Haryana 122003 · GSTIN: {business.gstin} ·
					thehim.in
				</p>
			</footer>
		</article>
	);
}
