-- Some existing databases have required promotion columns omitted by the current voucher model.
-- Supply defaults for new rows while keeping every existing voucher's values.
SET @first_order_default = IF(
  EXISTS(SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'vouchers'
      AND column_name = 'first_order_only' AND is_nullable = 'NO' AND column_default IS NULL),
  'ALTER TABLE vouchers ALTER COLUMN first_order_only SET DEFAULT 0',
  'SELECT 1'
);
PREPARE first_order_stmt FROM @first_order_default;
EXECUTE first_order_stmt;
DEALLOCATE PREPARE first_order_stmt;

SET @per_user_default = IF(
  EXISTS(SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'vouchers'
      AND column_name = 'max_uses_per_user' AND is_nullable = 'NO' AND column_default IS NULL),
  'ALTER TABLE vouchers ALTER COLUMN max_uses_per_user SET DEFAULT 1',
  'SELECT 1'
);
PREPARE per_user_stmt FROM @per_user_default;
EXECUTE per_user_stmt;
DEALLOCATE PREPARE per_user_stmt;
