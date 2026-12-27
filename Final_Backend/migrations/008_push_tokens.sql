-- Phones that get notifications. A phone belongs to whoever signed in on it last. Safe to run again.
CREATE TABLE IF NOT EXISTS PushTokens (
    token TEXT PRIMARY KEY,
    user_id INT NOT NULL REFERENCES Users(user_id) ON DELETE CASCADE,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_push_tokens_user ON PushTokens(user_id);
