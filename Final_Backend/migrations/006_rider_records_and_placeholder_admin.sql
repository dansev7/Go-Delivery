-- Every rider account needs a Riders row before it can be given orders.
-- Safe to run again.
INSERT INTO Riders (rider_id, status)
SELECT user_id, 'available' FROM Users u
WHERE role = 'rider' AND NOT EXISTS (SELECT 1 FROM Riders r WHERE r.rider_id = u.user_id);

-- Migration 002 creates a platform administrator with a made-up password hash.
-- Nobody can sign in with it, but such a powerful account should not stay active.
-- Create real administrators with "npm run create-admin".
UPDATE Users SET status = 'suspended'
WHERE email = 'platform@fooddelivery.com' AND password LIKE '$2b$10$8K8K8K%';
