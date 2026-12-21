CREATE TABLE IF NOT EXISTS hotel_room_days (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  room_id BIGINT NOT NULL,
  night DATE NOT NULL,
  capacity INT NULL,
  nightly_price BIGINT NULL,
  CONSTRAINT uq_room_night UNIQUE (room_id, night),
  CONSTRAINT fk_room_day_room FOREIGN KEY (room_id) REFERENCES hotel_rooms (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS order_checkins (
  order_id BIGINT NOT NULL PRIMARY KEY,
  token_digest VARCHAR(64) NULL UNIQUE,
  expires_at TIMESTAMP(6) NULL,
  checked_in_at TIMESTAMP(6) NULL,
  CONSTRAINT fk_checkin_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS trip_plans (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  public_id VARCHAR(36) NOT NULL UNIQUE,
  user_id BIGINT NOT NULL,
  title VARCHAR(120) NOT NULL,
  INDEX idx_trip_plan_user (user_id, id),
  CONSTRAINT fk_trip_plan_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS trip_plan_stops (
  plan_id BIGINT NOT NULL,
  stop_order INT NOT NULL,
  stop_key VARCHAR(36) NOT NULL,
  day_number INT NOT NULL,
  title VARCHAR(650) NOT NULL,
  service_public_id VARCHAR(36) NULL,
  order_public_id VARCHAR(36) NULL,
  PRIMARY KEY (plan_id, stop_order),
  CONSTRAINT fk_trip_stop_plan FOREIGN KEY (plan_id) REFERENCES trip_plans (id) ON DELETE CASCADE
);

SET @hold_idx = IF(
  EXISTS(SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'orders' AND index_name = 'idx_order_booking_hold'),
  'SELECT 1',
  'CREATE INDEX idx_order_booking_hold ON orders (status, payment_status, created_at)'
);
PREPARE hold_idx_stmt FROM @hold_idx;
EXECUTE hold_idx_stmt;
DEALLOCATE PREPARE hold_idx_stmt;
