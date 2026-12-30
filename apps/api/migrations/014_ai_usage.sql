-- How much AI was used, to keep the cost under control, and answers worth keeping for a while. Safe to run again.
CREATE TABLE IF NOT EXISTS AiUsage (
    day DATE NOT NULL DEFAULT CURRENT_DATE,
    user_id INT NOT NULL REFERENCES Users(user_id) ON DELETE CASCADE,
    requests INT NOT NULL DEFAULT 0,
    input_tokens BIGINT NOT NULL DEFAULT 0,
    output_tokens BIGINT NOT NULL DEFAULT 0,
    PRIMARY KEY (day, user_id)
);
CREATE TABLE IF NOT EXISTS AiAnswers (
    key TEXT PRIMARY KEY,           -- names the question and the facts it was asked with
    answer JSONB NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
