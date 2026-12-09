import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { getDb } from "@/lib/db";
import { sendOrderConfirmationEmail } from "@/lib/email/send";
import { verifyWebhookSignature } from "@/lib/razorpay";

type RazorpayWebhookPayload = {
	event?: string;
	payload?: {
		payment?: {
			entity?: {
				id?: string;
				order_id?: string;
				status?: string;
			};
		};
		order?: {
			entity?: {
				id?: string;
				status?: string;
			};
		};
	};
};

export async function POST(request: Request) {
	const rawBody = await request.text();
	const signature = request.headers.get("x-razorpay-signature") ?? "";

	if (!verifyWebhookSignature(rawBody, signature)) {
		return NextResponse.json(
			{ error: "Invalid webhook signature" },
			{ status: 401 },
		);
	}

	let body: RazorpayWebhookPayload;
	try {
		body = JSON.parse(rawBody) as RazorpayWebhookPayload;
	} catch {
		return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
	}

	const event = body.event ?? "";
	const paymentEntity = body.payload?.payment?.entity;
	const orderEntity = body.payload?.order?.entity;

	const razorpayOrderId = (
		paymentEntity?.order_id ||
		orderEntity?.id ||
		""
	).trim();
	const razorpayPaymentId = (paymentEntity?.id || "").trim();

	if (!razorpayOrderId) {
		return NextResponse.json({ ok: true, ignored: true });
	}

	const db = getDb();

	try {
		if (event === "payment.captured" || event === "order.paid") {
			const [rows] = await db.query<RowDataPacket[]>(
				`SELECT id, user_id, payment_status
         FROM orders
         WHERE razorpay_order_id = :razorpayOrderId
         LIMIT 1`,
				{ razorpayOrderId },
			);
			const row = rows?.[0];
			if (!row) {
				return NextResponse.json({ ok: true, ignored: "order_not_found" });
			}

			const orderId = Number(row.id);
			const ownerUserId = Number(row.user_id);

			if (String(row.payment_status) !== "paid") {
				const [updateResult] = await db.execute<ResultSetHeader>(
					`UPDATE orders
           SET status = CASE WHEN status = 'pending' THEN 'processing' ELSE status END,
               payment_status = 'paid',
               razorpay_payment_id = COALESCE(NULLIF(:paymentId, ''), razorpay_payment_id),
               placed_at = CURRENT_TIMESTAMP
           WHERE id = :id AND payment_status <> 'paid'`,
					{ id: orderId, paymentId: razorpayPaymentId },
				);

				if (updateResult.affectedRows > 0) {
					await db.execute("DELETE FROM cart_items WHERE user_id = :userId", {
						userId: ownerUserId,
					});
					try {
						await sendOrderConfirmationEmail(orderId);
					} catch (emailErr) {
						console.error("webhook order confirmation email error", emailErr);
					}
				}
			}

			return NextResponse.json({ ok: true, event, razorpayOrderId });
		}

		if (event === "payment.failed") {
			await db.execute<ResultSetHeader>(
				`UPDATE orders
         SET payment_status = 'failed',
             razorpay_payment_id = COALESCE(NULLIF(:paymentId, ''), razorpay_payment_id)
         WHERE razorpay_order_id = :razorpayOrderId
           AND payment_status = 'created'`,
				{ razorpayOrderId, paymentId: razorpayPaymentId },
			);

			return NextResponse.json({ ok: true, event, razorpayOrderId });
		}

		return NextResponse.json({ ok: true, ignored: event });
	} catch (error) {
		console.error("razorpay webhook error", error);
		return NextResponse.json(
			{ error: "Webhook processing error" },
			{ status: 500 },
		);
	}
}
