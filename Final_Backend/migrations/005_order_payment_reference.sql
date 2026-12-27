-- Links an order to its Chapa transaction so the server can verify the payment.
-- Safe to run again.
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS payment_ref VARCHAR(100);
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_payment_ref ON Orders(payment_ref);
