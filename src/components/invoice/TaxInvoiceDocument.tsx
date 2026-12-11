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

	const gstRate = effectiveGstRatePercent(taxCents, subtotalCents) || 18;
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
	const barcode = encodeCode128Bars(orderNumber);

	return (
		<>
			{/* eslint-disable-next-line @next/next/no-page-custom-font */}
			<link
				rel="stylesheet"
				href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600&family=Fraunces:ital,wght@0,400;0,500;1,400&family=Space+Mono:wght@400;700&display=swap"
			/>
			<div className="him-inv-page">
				<div className="him-inv-top">
					{/* eslint-disable-next-line @next/next/no-img-element */}
					<img src={logoSrc} alt="him" />
					<div className="him-inv-title">
						<h1>TAX INVOICE</h1>
						<p>Original for recipient</p>
					</div>
				</div>

				<div className="him-inv-cols">
					<div className="him-inv-col">
						<div className="him-inv-bar">Your details</div>
						<div className="him-inv-rows">
							<div className="him-inv-r">
								<b>Name</b>
								<span>{customerName}</span>
							</div>
							{model.buyerCompanyName && (
								<div className="him-inv-r">
									<b>Company</b>
									<span>{model.buyerCompanyName}</span>
								</div>
							)}
							{model.buyerGstin && (
								<div className="him-inv-r">
									<b>GSTIN</b>
									<span
										style={{
											fontFamily: "'Space Mono', monospace",
											fontSize: "7.6pt",
										}}
									>
										{model.buyerGstin}
									</span>
								</div>
							)}
							<div className="him-inv-r">
								<b>Email</b>
								<span>{customerEmail}</span>
							</div>
							<div className="him-inv-r">
								<b>Phone</b>
								<span>{customerPhone}</span>
							</div>
							<div className="him-inv-r">
								<b>Delivery &amp; billing address</b>
								<span>
									{addressLines.length > 0
										? addressLines.map((line, i) => (
											<span key={`${line}-${i}`}>
												{line}
												{i < addressLines.length - 1 ? <br /> : null}
											</span>
										))
										: "—"}
								</span>
							</div>
							<div className="him-inv-r">
								<b>Payment method</b>
								<span>{paymentMethodLabel}</span>
							</div>
							<div className="him-inv-r">
								<b>Transaction ID</b>
								<span
									style={{
										fontFamily: "'Space Mono', monospace",
										fontSize: "7.6pt",
									}}
								>
									{paymentId || "—"}
								</span>
							</div>
							<div className="him-inv-r">
								<b>Delivery method</b>
								<span>Standard delivery</span>
							</div>
						</div>
					</div>

					<div className="him-inv-col">
						<div className="him-inv-bar">Order details</div>
						<div className="him-inv-rows">
							<div className="him-inv-r">
								<b>Invoice date</b>
								<span>{placedAtLabel}</span>
							</div>
							<div className="him-inv-r">
								<b>Invoice number</b>
								<span
									style={{
										fontFamily: "'Space Mono', monospace",
										fontSize: "7.8pt",
									}}
								>
									{invoiceNumber}
								</span>
							</div>
							<div className="him-inv-r">
								<b>Order number</b>
								<span
									style={{
										fontFamily: "'Space Mono', monospace",
										fontSize: "7.8pt",
									}}
								>
									{orderNumber}
								</span>
							</div>
							<div className="him-inv-r">
								<b>Order date</b>
								<span>{placedAtLabel}</span>
							</div>
							<div className="him-inv-r">
								<b>Place of supply</b>
								<span>
									{gst.placeOfSupply} ({gst.placeOfSupplyCode})
								</span>
							</div>
							<div className="him-inv-r">
								<b>Reverse charge</b>
								<span>No</span>
							</div>
						</div>

						<div className="him-inv-sold">
							<div className="him-inv-bar">Sold by</div>
							<div className="him-inv-rows">
								<div
									className="him-inv-r"
									style={{ display: "block", paddingTop: "2.4mm" }}
								>
									<span className="nm">{business.legalName}</span>
									<br />
									First Floor, F-17, Royal Residency,
									<br />
									Sushant Lok Phase 2,
									<br />
									Gurugram, Haryana 122003, India
									<br />
									GSTIN : {business.gstin}
								</div>
							</div>
						</div>
					</div>
				</div>

				<div className="him-inv-sec">
					<div className="him-inv-bar">Order summary</div>
					<table className="him-inv-table">
						<thead>
							<tr>
								<th className="l" style={{ width: "30%" }}>
									Desc.
								</th>
								<th>HSN code</th>
								<th>Size</th>
								<th>Qty.</th>
								<th>Unit price</th>
								<th>Discount</th>
								<th>{gst.mode === "intra" ? "CGST/SGST" : "IGST"}</th>
								<th>{gst.mode === "intra" ? "Tax amount" : "IGST amount"}</th>
								<th>Total price</th>
							</tr>
						</thead>
						<tbody>
							{items.map((item, idx) => {
								const { lineIncl, lineTax, unitTaxable } = invoiceLineAmounts(
									item,
									taxCents,
									totalCents,
								);
								return (
									<tr key={`${item.name}-${idx}`}>
										<td className="l desc">
											<div className="p">{item.name}</div>
											<div className="s">Order #{orderNumber}</div>
										</td>
										<td>{item.hsnCode || "—"}</td>
										<td>{item.size || "—"}</td>
										<td>{item.qty}</td>
										<td>{formatInvoiceMoney(unitTaxable, currency)}</td>
										<td>{formatInvoiceMoney(0, currency)}</td>
										<td>
											{gst.mode === "intra"
												? `${halfRate}%+${halfRate}%`
												: `${gstRate}%`}
										</td>
										<td>{formatInvoiceMoney(lineTax, currency)}</td>
										<td>{formatInvoiceMoney(lineIncl, currency)}</td>
									</tr>
								);
							})}
						</tbody>
					</table>
					<p
						style={{
							fontSize: "6.6pt",
							color: "var(--mute)",
							marginTop: "2mm",
						}}
					>
						Unit price is the taxable value, exclusive of GST. Total price is
						inclusive of{" "}
						{gst.mode === "intra"
							? `${gstRate}% GST (${halfRate}% CGST + ${halfRate}% SGST)`
							: `${gstRate}% IGST`}
						.
					</p>
				</div>

				<div className="him-inv-mid">
					<div className="him-inv-codes">
						<svg
							viewBox={`0 0 ${barcode.totalWidth} 36`}
							style={{ width: "49.84mm", height: "11mm" }}
							preserveAspectRatio="none"
							role="img"
							aria-label={`Barcode for order ${orderNumber}`}
						>
							<rect width="100%" height="100%" fill="#ffffff" />
							{barcode.bars.map((bar, i) => (
								<rect
									key={i}
									x={bar.x}
									y={3}
									width={bar.w}
									height={30}
									fill="#1a1a1a"
								/>
							))}
						</svg>
						<div>{orderNumber}</div>
						<div className="m">
							Returns &amp; exchanges: ready-to-wear and made-to-measure pieces
							follow different terms. Full details on our policy page at
							thehim.in.
						</div>
					</div>

					<div className="him-inv-tot">
						<div className="l k">
							<span>Products total (incl. GST)</span>
							<span>{formatInvoiceMoney(totalCents, currency)}</span>
						</div>
						<div className="l k">
							<span>Discounts</span>
							<span>–{formatInvoiceMoney(0, currency)}</span>
						</div>
						<div className="l k">
							<span>Delivery</span>
							<span>FREE</span>
						</div>
						<div className="grand">
							<span>TOTAL</span>
							<b>{formatInvoiceMoney(totalCents, currency)}</b>
						</div>
						<div className="him-inv-words">{amountInWordsInr(totalCents)}</div>
						<div className="him-inv-tax">
							<div className="l">
								<b>Excluding GST</b>
								<span>{formatInvoiceMoney(subtotalCents, currency)}</span>
							</div>
							{gst.mode === "intra" ? (
								<>
									<div className="l">
										<b>CGST rate: {halfRate}%</b>
										<span>{formatInvoiceMoney(gst.cgstCents, currency)}</span>
									</div>
									<div className="l">
										<b>SGST rate: {halfRate}%</b>
										<span>{formatInvoiceMoney(gst.sgstCents, currency)}</span>
									</div>
								</>
							) : (
								<div className="l">
									<b>IGST rate: {gstRate}%</b>
									<span>{formatInvoiceMoney(gst.igstCents, currency)}</span>
								</div>
							)}
						</div>
					</div>
				</div>

				<div className="him-inv-sign">
					<div>
						<b>For {business.legalName}</b>
						Authorised signatory
					</div>
				</div>

				<div className="him-inv-foot">
					This is a computer-generated tax invoice. Questions? Reply to your
					order email or write to wegotyou@thehim.in.
					<div className="tag">It’s just him.</div>
					HIM never asks for payment through links on WhatsApp, SMS or email.
					Pay only on <b>thehim.in</b>, and disregard any unusual payment
					request.
					<br />
					<b>{business.legalName}</b> · First Floor, F-17, Royal Residency,
					Sushant Lok Phase 2, Gurugram, Haryana 122003 · GSTIN:{" "}
					{business.gstin} · thehim.in
				</div>
			</div>
		</>
	);
}
