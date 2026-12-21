-- Coordinates are the actual venue position where known and the departure/city
-- centre for route-like products. Partner edits can replace these coordinates.
SET @add_latitude = IF(
  (SELECT COUNT(*) FROM information_schema.columns
   WHERE table_schema = DATABASE() AND table_name = 'services' AND column_name = 'latitude') = 0,
  'ALTER TABLE services ADD COLUMN latitude DECIMAL(10,7) NULL AFTER location',
  'SELECT 1'
);
PREPARE add_latitude_stmt FROM @add_latitude;
EXECUTE add_latitude_stmt;
DEALLOCATE PREPARE add_latitude_stmt;

SET @add_longitude = IF(
  (SELECT COUNT(*) FROM information_schema.columns
   WHERE table_schema = DATABASE() AND table_name = 'services' AND column_name = 'longitude') = 0,
  'ALTER TABLE services ADD COLUMN longitude DECIMAL(10,7) NULL AFTER latitude',
  'SELECT 1'
);
PREPARE add_longitude_stmt FROM @add_longitude;
EXECUTE add_longitude_stmt;
DEALLOCATE PREPARE add_longitude_stmt;

UPDATE services SET latitude = 12.2165000, longitude = 109.2424000 WHERE public_id = '0e9b59a2-02e5-4f0c-a3bf-28a923b44d0a' AND latitude IS NULL;
UPDATE services SET latitude = 10.7950000, longitude = 106.7219000 WHERE public_id = 'b4572474-d9eb-4f59-84da-96029e47eb76' AND latitude IS NULL;
UPDATE services SET latitude = 12.2387000, longitude = 109.1967000 WHERE public_id = '85d51446-e1e3-431f-a5ef-24d8e1129c87' AND latitude IS NULL;
UPDATE services SET latitude = 10.2937000, longitude = 103.9821000 WHERE public_id = '1e29c427-78b1-4edd-92a6-43a3564117d6' AND latitude IS NULL;
UPDATE services SET latitude = 15.8805000, longitude = 108.5080000 WHERE public_id = 'ecb4edca-ccf5-48d7-a9ee-2c82b1aa5ccf' AND latitude IS NULL;

UPDATE services SET latitude = 12.2388000, longitude = 109.1967000 WHERE public_id = 'd16f0a2f-ebdb-4dfb-9f9a-adffe8703de9' AND latitude IS NULL;
UPDATE services SET latitude = 10.2899000, longitude = 103.9840000 WHERE public_id = '2cf62f27-f836-4a07-81ac-3a818fe9bbb3' AND latitude IS NULL;
UPDATE services SET latitude = 16.0544000, longitude = 108.2022000 WHERE public_id = '678fce22-e3af-4bf3-aa9e-003e4a5aab18' AND latitude IS NULL;
UPDATE services SET latitude = 22.3364000, longitude = 103.8438000 WHERE public_id = 'abc454f6-5f8f-4286-be00-cbfe8de86c13' AND latitude IS NULL;

UPDATE services SET latitude = 10.3308000, longitude = 103.8552000 WHERE public_id = '1fb78eb1-a191-43ec-8466-14df035e4cdd' AND latitude IS NULL;
UPDATE services SET latitude = 15.9950000, longitude = 107.9970000 WHERE public_id = '1c0a53bd-cd39-4289-b58e-006ca50bf331' AND latitude IS NULL;
UPDATE services SET latitude = 10.3379000, longitude = 103.8945000 WHERE public_id = '9f4e4153-8ac5-45c2-97b8-54ac0addb134' AND latitude IS NULL;
UPDATE services SET latitude = 12.2177000, longitude = 109.2424000 WHERE public_id = '0631da5e-04f5-4808-995f-1d69f7cae347' AND latitude IS NULL;
UPDATE services SET latitude = 12.2388000, longitude = 109.1967000 WHERE public_id = '23b797ec-bdde-42fa-918a-b24c1cd2e896' AND latitude IS NULL;
UPDATE services SET latitude = 10.8655000, longitude = 106.8022000 WHERE public_id = '2297f2a0-2495-4414-ab3a-bedacddf3604' AND latitude IS NULL;
UPDATE services SET latitude = 20.9101000, longitude = 107.1839000 WHERE public_id = 'a4f7dd86-7ac2-40c1-b689-500733f540f2' AND latitude IS NULL;
UPDATE services SET latitude = 15.8793000, longitude = 108.3380000 WHERE public_id = '8187c8d2-d038-441c-8dfc-94295d891524' AND latitude IS NULL;
UPDATE services SET latitude = 12.2388000, longitude = 109.1967000 WHERE public_id = '52eb03c7-6c65-470f-9ac7-dc2caf6ba9ea' AND latitude IS NULL;

-- Transport products use the departure point so distance searches remain useful.
UPDATE services SET latitude = 10.8231000, longitude = 106.6297000 WHERE public_id IN (
  '20159129-6ef7-4070-bb43-d52ffc6dcfc4', 'aacfab88-c395-4d6e-99cc-a114a0c54830',
  'ed4d9b2d-f381-4493-b49f-a17cbdaadd95', '78702b30-d912-4a89-81bb-ad4cc3466a5e',
  '72df9767-7b6a-4a22-8782-997ebde9633d', '61f7638d-224a-4b87-8fc9-a958f60ee027'
) AND latitude IS NULL;
UPDATE services SET latitude = 21.0285000, longitude = 105.8542000 WHERE public_id IN (
  'd6f426dc-3b04-46d7-b158-8dd9199ee17c', 'c2a64097-1ad7-450e-9d45-85a584128f2b',
  '1dbf1edc-9be2-492f-b9f7-d660092c4575', 'f207d9d9-c4ec-4df0-8983-ead10a31c3c2',
  '4c48d307-4794-4f0d-bc24-38b43c6a1fd8'
) AND latitude IS NULL;
