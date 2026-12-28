-- Money sent back through Chapa. payment_status becomes 'refunded' only when Chapa confirms it. Safe to run again.
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS refund_ref TEXT;
-- sending: asked, no answer known. initiated and processing: Chapa is working on it. reversed: it failed.
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS refund_status TEXT
    CHECK (refund_status IN ('sending', 'initiated', 'processing', 'reversed', 'refunded'));
CREATE INDEX IF NOT EXISTS idx_orders_refund_running ON Orders(order_id) WHERE refund_status IN ('initiated', 'processing');
