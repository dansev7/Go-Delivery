-- What a professional platform needs around an order: options, several addresses, favourites, promo codes,
-- cash, fees and commission, a "ready" step, and who cancelled why. Only adds to the database. Safe to run again.

-- 1. Orders -------------------------------------------------------------------
ALTER TABLE Orders DROP CONSTRAINT IF EXISTS orders_order_status_check;
ALTER TABLE Orders ADD CONSTRAINT orders_order_status_check
    CHECK (order_status IN ('pending', 'confirmed', 'preparing', 'ready', 'on_the_way', 'delivered', 'cancelled'));

-- total_price is what the customer pays: food_price - discount + customer_fee.
-- delivery_fee is what the rider earns, commission what the platform keeps of the food.
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS food_price NUMERIC(10, 2);
UPDATE Orders SET food_price = total_price WHERE food_price IS NULL;
ALTER TABLE Orders ALTER COLUMN food_price SET NOT NULL;
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS discount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount >= 0);
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS customer_fee NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (customer_fee >= 0);
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS commission NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (commission >= 0);
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS promo_code TEXT;
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'chapa' CHECK (payment_method IN ('chapa', 'cash'));
-- The restaurant works on an order once it is paid, or straight away when it is paid in cash at the door
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS placed BOOLEAN
    GENERATED ALWAYS AS (payment_method = 'cash' OR payment_status IN ('paid', 'refunded')) STORED;
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS cash_received_at TIMESTAMP; -- the rider handed the money to the office
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS note TEXT;                  -- for the rider: gate, floor, who to ask for
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION CHECK (latitude BETWEEN -90 AND 90);
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION CHECK (longitude BETWEEN -180 AND 180);
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS rider_accepted_at TIMESTAMP;
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS ready_at TIMESTAMP;
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS cancelled_by TEXT CHECK (cancelled_by IN ('customer', 'restaurant', 'office'));
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS cancel_reason TEXT;
-- The app names each attempt to order, so a repeated request after a lost answer makes no second order
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS request_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_request ON Orders(customer_id, request_id) WHERE request_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_promo ON Orders(promo_code, customer_id) WHERE promo_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_cash_open ON Orders(rider_id)
    WHERE payment_method = 'cash' AND order_status = 'delivered' AND cash_received_at IS NULL;

CREATE OR REPLACE FUNCTION record_order_times()
RETURNS TRIGGER AS $$
BEGIN
    -- A server of the version before this one does not know food_price: it may still run during an update
    NEW.food_price := COALESCE(NEW.food_price, NEW.total_price);
    -- Cash changes hands at the door
    IF NEW.order_status = 'delivered' AND NEW.payment_method = 'cash' AND NEW.payment_status IN ('pending', 'failed') THEN
        NEW.payment_status := 'paid';
    END IF;
    IF NEW.payment_status = 'paid' AND NEW.paid_at IS NULL
       AND (TG_OP = 'INSERT' OR OLD.payment_status IS DISTINCT FROM 'paid') THEN
        NEW.paid_at := CURRENT_TIMESTAMP;
    END IF;
    IF NEW.promised_at IS NULL AND (NEW.payment_method = 'cash' OR NEW.payment_status = 'paid')
       AND (TG_OP = 'INSERT' OR OLD.payment_status IS DISTINCT FROM NEW.payment_status) THEN
        NEW.promised_at := CURRENT_TIMESTAMP + make_interval(mins => COALESCE(
            (SELECT NULLIF(average_delivery_time, 0) FROM Restaurants WHERE restaurant_id = NEW.restaurant_id), 45));
    END IF;
    IF TG_OP = 'INSERT' OR NEW.order_status IS DISTINCT FROM OLD.order_status THEN
        IF NEW.order_status IN ('confirmed', 'preparing', 'ready') THEN
            NEW.confirmed_at := COALESCE(NEW.confirmed_at, CURRENT_TIMESTAMP);
        END IF;
        IF NEW.order_status = 'ready' THEN
            NEW.ready_at := COALESCE(NEW.ready_at, CURRENT_TIMESTAMP);
        ELSIF NEW.order_status = 'on_the_way' THEN
            NEW.picked_up_at := COALESCE(NEW.picked_up_at, CURRENT_TIMESTAMP);
        ELSIF NEW.order_status = 'delivered' THEN
            NEW.delivery_time := COALESCE(NEW.delivery_time, CURRENT_TIMESTAMP);
        ELSIF NEW.order_status = 'cancelled' THEN
            NEW.cancelled_at := COALESCE(NEW.cancelled_at, CURRENT_TIMESTAMP);
        END IF;
    END IF;
    IF NEW.rider_id IS NULL THEN
        NEW.rider_accepted_at := NULL;
    ELSIF TG_OP = 'INSERT' OR NEW.rider_id IS DISTINCT FROM OLD.rider_id THEN
        NEW.rider_accepted_at := CURRENT_TIMESTAMP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- queries/adminQueries.js repeats this condition word for word, or the index is not used
DROP INDEX IF EXISTS idx_orders_unfinished;
CREATE INDEX IF NOT EXISTS idx_orders_open ON Orders(order_id)
    WHERE order_status IN ('pending', 'confirmed', 'preparing', 'ready', 'on_the_way')
       OR (order_status = 'cancelled' AND payment_status = 'paid');

-- 2. Dishes with options --------------------------------------------------------
-- [{ "id", "name", "required", "max", "choices": [{ "id", "name", "price", "available" }] }], checked by services/options.js
ALTER TABLE MenuItems ADD COLUMN IF NOT EXISTS options JSONB NOT NULL DEFAULT '[]';
-- What was chosen, as it was called and priced then. OrderItems.price includes it.
ALTER TABLE OrderItems ADD COLUMN IF NOT EXISTS options JSONB NOT NULL DEFAULT '[]';
ALTER TABLE OrderItems ADD COLUMN IF NOT EXISTS note TEXT;

-- 3. Restaurants ------------------------------------------------------------------
ALTER TABLE Restaurants ADD COLUMN IF NOT EXISTS paused_until TIMESTAMP;

-- 4. Customers --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS CustomerAddresses (
    address_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES Users(user_id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    address TEXT NOT NULL,
    note TEXT,
    latitude DOUBLE PRECISION CHECK (latitude BETWEEN -90 AND 90),
    longitude DOUBLE PRECISION CHECK (longitude BETWEEN -180 AND 180),
    used_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP -- the last one used is offered first
);
CREATE INDEX IF NOT EXISTS idx_customer_addresses_user ON CustomerAddresses(user_id, used_at DESC);
-- The one address people had so far. The mark keeps an address that was deleted later from coming back.
CREATE TABLE IF NOT EXISTS MigrationMarks (name TEXT PRIMARY KEY, done_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP);
INSERT INTO CustomerAddresses (user_id, label, address)
    SELECT user_id, 'Home', TRIM(address) FROM Users
    WHERE role = 'customer' AND status <> 'deleted' AND LENGTH(TRIM(COALESCE(address, ''))) > 0
      AND NOT EXISTS (SELECT 1 FROM MigrationMarks WHERE name = 'addresses_from_profiles');
INSERT INTO MigrationMarks (name) VALUES ('addresses_from_profiles') ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS Favorites (
    user_id INT NOT NULL REFERENCES Users(user_id) ON DELETE CASCADE,
    restaurant_id INT NOT NULL REFERENCES Restaurants(restaurant_id) ON DELETE CASCADE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, restaurant_id)
);

-- 5. Riders: where they are while they deliver ----------------------------------
ALTER TABLE Riders ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION CHECK (latitude BETWEEN -90 AND 90);
ALTER TABLE Riders ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION CHECK (longitude BETWEEN -180 AND 180);
ALTER TABLE Riders ADD COLUMN IF NOT EXISTS position_at TIMESTAMP;

-- 6. The office --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS PromoCodes (
    code TEXT PRIMARY KEY CHECK (code = UPPER(code)),
    percent INT CHECK (percent BETWEEN 1 AND 90),
    amount NUMERIC(10, 2) CHECK (amount > 0),
    max_discount NUMERIC(10, 2) CHECK (max_discount > 0),
    min_order NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (min_order >= 0),
    starts_at TIMESTAMP,
    ends_at TIMESTAMP,
    max_uses INT CHECK (max_uses > 0),
    per_customer INT NOT NULL DEFAULT 1 CHECK (per_customer > 0),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK ((percent IS NULL) <> (amount IS NULL))
);

-- Only what was changed; services/settings.js knows the defaults
CREATE TABLE IF NOT EXISTS Settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_by INT REFERENCES Users(user_id) ON DELETE SET NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
