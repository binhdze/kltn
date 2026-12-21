SET @add_checkout_url = IF(
  (SELECT COUNT(*) FROM information_schema.columns
   WHERE table_schema = DATABASE() AND table_name = 'payments' AND column_name = 'checkout_url') = 0,
  'ALTER TABLE payments ADD COLUMN checkout_url VARCHAR(1000) NULL AFTER qr_code_url',
  'SELECT 1'
);
PREPARE add_checkout_url_stmt FROM @add_checkout_url;
EXECUTE add_checkout_url_stmt;
DEALLOCATE PREPARE add_checkout_url_stmt;
