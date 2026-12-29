-- Every payment that was started, not only the last one of an order. A customer who tries twice can pay
-- twice, and that must be seen and returned. Only adds to the database. Safe to run again.
CREATE TABLE IF NOT EXISTS Payments (
    reference TEXT PRIMARY KEY,           -- the name we gave the payment at Chapa
    order_id INT NOT NULL REFERENCES Orders(order_id), -- an order somebody may still pay for cannot be deleted
    amount NUMERIC(10, 2) NOT NULL,
    -- pending: started; paid: this one paid the order; extra: came in on top and goes back to the customer
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'extra')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    checked_at TIMESTAMP,
    refund_status TEXT CHECK (refund_status IN ('sending', 'initiated', 'processing', 'refunded', 'reversed')), -- of an extra payment
    refund_ref TEXT
);
CREATE INDEX IF NOT EXISTS idx_payments_order ON Payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_open ON Payments(created_at) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_payments_extra ON Payments(created_at) WHERE status = 'extra';
INSERT INTO Payments (reference, order_id, amount, status, created_at)
    SELECT payment_ref, order_id, total_price, CASE WHEN payment_status IN ('paid', 'refunded') THEN 'paid' ELSE 'pending' END, COALESCE(order_time, CURRENT_TIMESTAMP)
    FROM Orders WHERE payment_ref IS NOT NULL
ON CONFLICT DO NOTHING;
