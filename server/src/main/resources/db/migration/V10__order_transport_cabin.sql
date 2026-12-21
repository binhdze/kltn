SET @add_order_cabin = IF(
  EXISTS(SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'orders' AND column_name = 'cabin_class'),
  'SELECT 1',
  'ALTER TABLE orders ADD COLUMN cabin_class VARCHAR(100) NULL'
);
PREPARE order_cabin_stmt FROM @add_order_cabin;
EXECUTE order_cabin_stmt;
DEALLOCATE PREPARE order_cabin_stmt;
