-- Customers can say what went wrong, restaurants and riders can apply, riders can skip a delivery. Safe to run again.
CREATE TABLE IF NOT EXISTS Complaints (
    complaint_id SERIAL PRIMARY KEY,
    order_id INT NOT NULL REFERENCES Orders(order_id) ON DELETE CASCADE,
    customer_id INT NOT NULL REFERENCES Users(user_id) ON DELETE CASCADE,
    topic TEXT NOT NULL CHECK (topic IN ('late', 'missing', 'quality', 'rider', 'payment', 'other')),
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'solved')),
    answer TEXT,
    solved_by INT REFERENCES Users(user_id) ON DELETE SET NULL,
    solved_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
-- One open complaint for an order: more to say belongs into the same one
CREATE UNIQUE INDEX IF NOT EXISTS idx_complaints_open ON Complaints(order_id) WHERE status = 'open';
CREATE INDEX IF NOT EXISTS idx_complaints_latest ON Complaints(status, complaint_id DESC);
CREATE INDEX IF NOT EXISTS idx_complaints_customer ON Complaints(customer_id, complaint_id DESC);

CREATE TABLE IF NOT EXISTS Applications (
    application_id SERIAL PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('restaurant', 'rider')),
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone_number TEXT NOT NULL,
    business TEXT,          -- name of the restaurant
    location TEXT,
    vehicle TEXT,           -- of a rider
    message TEXT,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'approved', 'declined')),
    note TEXT,              -- what the office checked
    decided_by INT REFERENCES Users(user_id) ON DELETE SET NULL,
    decided_at TIMESTAMP,
    user_id INT REFERENCES Users(user_id) ON DELETE SET NULL, -- the account it became
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_applications_new ON Applications(kind, LOWER(email)) WHERE status = 'new';
CREATE INDEX IF NOT EXISTS idx_applications_latest ON Applications(status, application_id DESC);

-- A rider does not see a delivery again that they passed on
CREATE TABLE IF NOT EXISTS SkippedDeliveries (
    rider_id INT NOT NULL REFERENCES Riders(rider_id) ON DELETE CASCADE,
    order_id INT NOT NULL REFERENCES Orders(order_id) ON DELETE CASCADE,
    skipped_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (rider_id, order_id)
);
