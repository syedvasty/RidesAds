ALTER TABLE "Payment" ADD COLUMN "refundOfPaymentId" UUID;

CREATE INDEX "Payment_refundOfPaymentId_status_idx" ON "Payment"("refundOfPaymentId", "status");

ALTER TABLE "Payment"
ADD CONSTRAINT "Payment_refundOfPaymentId_fkey"
FOREIGN KEY ("refundOfPaymentId") REFERENCES "Payment"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
