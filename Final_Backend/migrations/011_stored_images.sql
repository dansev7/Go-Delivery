-- Uploaded images, for hosts that lose their files when they restart (IMAGE_STORE=database). Safe to run again.
CREATE TABLE IF NOT EXISTS StoredImages (
    name TEXT PRIMARY KEY, -- hash of the content and the type, as in /uploads/<name>
    data BYTEA NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
