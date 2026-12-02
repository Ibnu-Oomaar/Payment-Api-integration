ALTER TABLE "Product"
ADD COLUMN "description" TEXT,
ADD COLUMN "imageUrl" TEXT,
ADD COLUMN "currency" TEXT NOT NULL DEFAULT 'USD';

ALTER TABLE "Payment"
ADD COLUMN "productId" TEXT;

CREATE INDEX "Payment_productId_idx" ON "Payment"("productId");

ALTER TABLE "Payment"
ADD CONSTRAINT "Payment_productId_fkey"
FOREIGN KEY ("productId") REFERENCES "Product"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
