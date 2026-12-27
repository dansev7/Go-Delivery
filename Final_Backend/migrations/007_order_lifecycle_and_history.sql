-- Order times, ratings that follow reviews, map positions, and history that
-- survives deletions. Only adds to the database. Safe to run again.

-- 1. When things happened ----------------------------------------------------
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP;
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS promised_at TIMESTAMP;
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMP;
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS picked_up_at TIMESTAMP;
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMP;
-- delivery_time already existed but was never filled in

CREATE OR REPLACE FUNCTION record_order_times()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.payment_status = 'paid' AND NEW.paid_at IS NULL
       AND (TG_OP = 'INSERT' OR OLD.payment_status IS DISTINCT FROM 'paid') THEN
        NEW.paid_at := CURRENT_TIMESTAMP;
        NEW.promised_at := CURRENT_TIMESTAMP + make_interval(mins => COALESCE(
            (SELECT NULLIF(average_delivery_time, 0) FROM Restaurants WHERE restaurant_id = NEW.restaurant_id), 45));
    END IF;
    IF TG_OP = 'INSERT' OR NEW.order_status IS DISTINCT FROM OLD.order_status THEN
        IF NEW.order_status IN ('confirmed', 'preparing') THEN
            NEW.confirmed_at := COALESCE(NEW.confirmed_at, CURRENT_TIMESTAMP);
        ELSIF NEW.order_status = 'on_the_way' THEN
            NEW.picked_up_at := COALESCE(NEW.picked_up_at, CURRENT_TIMESTAMP);
        ELSIF NEW.order_status = 'delivered' THEN
            NEW.delivery_time := COALESCE(NEW.delivery_time, CURRENT_TIMESTAMP);
        ELSIF NEW.order_status = 'cancelled' THEN
            NEW.cancelled_at := COALESCE(NEW.cancelled_at, CURRENT_TIMESTAMP);
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS record_order_times ON Orders;
CREATE TRIGGER record_order_times BEFORE INSERT OR UPDATE ON Orders
    FOR EACH ROW EXECUTE FUNCTION record_order_times();

-- 2. Ratings follow the reviews ----------------------------------------------
ALTER TABLE Restaurants ADD COLUMN IF NOT EXISTS rating_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE MenuItems ADD COLUMN IF NOT EXISTS rating_count INTEGER NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION refresh_ratings(p_restaurant INTEGER, p_item INTEGER)
RETURNS VOID AS $$
    UPDATE Restaurants SET (rating, rating_count) =
        (SELECT COALESCE(ROUND(AVG(rating), 2), 0), COUNT(*) FROM RatingsAndReviews WHERE restaurant_id = p_restaurant)
    WHERE restaurant_id = p_restaurant;
    UPDATE MenuItems SET (rating, rating_count) =
        (SELECT COALESCE(ROUND(AVG(rating), 2), 0), COUNT(*) FROM RatingsAndReviews WHERE menu_item_id = p_item)
    WHERE menu_item_id = p_item;
$$ LANGUAGE sql;

CREATE OR REPLACE FUNCTION on_review_change()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP <> 'INSERT' THEN PERFORM refresh_ratings(OLD.restaurant_id, OLD.menu_item_id); END IF;
    IF TG_OP <> 'DELETE' THEN PERFORM refresh_ratings(NEW.restaurant_id, NEW.menu_item_id); END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_review_change ON RatingsAndReviews;
CREATE TRIGGER on_review_change AFTER INSERT OR UPDATE OR DELETE ON RatingsAndReviews
    FOR EACH ROW EXECUTE FUNCTION on_review_change();

-- Reviews written before this migration
UPDATE RatingsAndReviews rr SET restaurant_id = mi.restaurant_id
FROM MenuItems mi WHERE mi.menu_item_id = rr.menu_item_id AND rr.restaurant_id IS NULL;
SELECT refresh_ratings(restaurant_id, NULL) FROM Restaurants;
SELECT refresh_ratings(NULL, menu_item_id) FROM MenuItems;

-- 3. Positions for the rider's map -------------------------------------------
ALTER TABLE Restaurants ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION CHECK (latitude BETWEEN -90 AND 90);
ALTER TABLE Restaurants ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION CHECK (longitude BETWEEN -180 AND 180);
ALTER TABLE Branches ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION CHECK (latitude BETWEEN -90 AND 90);
ALTER TABLE Branches ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION CHECK (longitude BETWEEN -180 AND 180);

-- 4. Deleting something must not delete the orders it was part of ------------
ALTER TABLE Restaurants ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;
ALTER TABLE MenuItems ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

ALTER TABLE Orders DROP CONSTRAINT IF EXISTS orders_customer_id_fkey;
ALTER TABLE Orders ADD CONSTRAINT orders_customer_id_fkey
    FOREIGN KEY (customer_id) REFERENCES Users(user_id) ON DELETE RESTRICT;
ALTER TABLE Orders DROP CONSTRAINT IF EXISTS orders_restaurant_id_fkey;
ALTER TABLE Orders ADD CONSTRAINT orders_restaurant_id_fkey
    FOREIGN KEY (restaurant_id) REFERENCES Restaurants(restaurant_id) ON DELETE RESTRICT;
ALTER TABLE OrderItems DROP CONSTRAINT IF EXISTS orderitems_menu_item_id_fkey;
ALTER TABLE OrderItems ADD CONSTRAINT orderitems_menu_item_id_fkey
    FOREIGN KEY (menu_item_id) REFERENCES MenuItems(menu_item_id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_orders_order_time ON Orders(order_time DESC);
