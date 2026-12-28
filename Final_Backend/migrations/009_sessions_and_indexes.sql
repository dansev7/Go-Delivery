-- Logins that end when the password changes, and indexes for the lists the apps ask for. Safe to run again.

-- 1. A login remembers the version it was made with. A new password makes every older login invalid.
ALTER TABLE Users ADD COLUMN IF NOT EXISTS token_version INT NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION end_logins()
RETURNS TRIGGER AS $$
BEGIN
    NEW.token_version := OLD.token_version + 1;
    DELETE FROM PushTokens WHERE user_id = NEW.user_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS end_logins ON Users;
CREATE TRIGGER end_logins BEFORE UPDATE ON Users
    FOR EACH ROW WHEN (OLD.password IS DISTINCT FROM NEW.password) EXECUTE FUNCTION end_logins();

-- 2. Lists -------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_users_lower_email ON Users(LOWER(email));
CREATE INDEX IF NOT EXISTS idx_orders_customer_latest ON Orders(customer_id, order_id DESC);
CREATE INDEX IF NOT EXISTS idx_orders_restaurant_latest ON Orders(restaurant_id, order_id DESC);
CREATE INDEX IF NOT EXISTS idx_orders_restaurant_time ON Orders(restaurant_id, order_time);
CREATE INDEX IF NOT EXISTS idx_orders_rider_latest ON Orders(rider_id, order_status, COALESCE(delivery_time, updated_at) DESC, order_id DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_restaurant_latest ON RatingsAndReviews(restaurant_id, review_id DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_customer_item ON RatingsAndReviews(customer_id, menu_item_id);
-- The few orders somebody still has to do something about, out of all orders ever.
-- queries/adminQueries.js repeats this condition word for word, or the index is not used.
CREATE INDEX IF NOT EXISTS idx_orders_unfinished ON Orders(order_id)
    WHERE order_status IN ('pending', 'confirmed', 'preparing', 'on_the_way')
       OR (order_status = 'cancelled' AND payment_status = 'paid');

-- The indexes above start with the same column, so these only slowed down writing
DROP INDEX IF EXISTS idx_orders_customer_id, idx_orders_restaurant_id, idx_orders_rider_id, idx_reviews_restaurant_id, idx_users_email;
