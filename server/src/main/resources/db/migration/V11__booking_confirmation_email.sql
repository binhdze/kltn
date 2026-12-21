SET @add_email_checkin = IF(
  EXISTS(SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'order_checkins' AND column_name = 'email_token_digest'),
  'SELECT 1',
  'ALTER TABLE order_checkins ADD COLUMN email_token_digest VARCHAR(64) NULL UNIQUE'
);
PREPARE email_checkin_stmt FROM @add_email_checkin;
EXECUTE email_checkin_stmt;
DEALLOCATE PREPARE email_checkin_stmt;

CREATE TABLE IF NOT EXISTS order_confirmation_emails (
  order_id BIGINT NOT NULL PRIMARY KEY,
  attempts INT NOT NULL DEFAULT 0,
  next_attempt_at TIMESTAMP(6) NULL,
  sent_at TIMESTAMP(6) NULL,
  INDEX idx_confirmation_email_due (next_attempt_at),
  CONSTRAINT fk_confirmation_email_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE
);
