-- Refresh only known demo image URLs so administrator changes are retained.

UPDATE travel_guides
SET hero_image = '/images/catalog/phu-quoc.webp',
    gallery_json = CASE
        WHEN gallery_json IS NULL OR TRIM(gallery_json) IN ('', '[]') THEN JSON_ARRAY('/images/catalog/phu-quoc-resort.webp')
        WHEN JSON_VALID(gallery_json) THEN CASE WHEN CAST(gallery_json AS JSON) = JSON_ARRAY('https://images.unsplash.com/photo-1559628233-100c798642d4?w=1200', 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=1200', 'https://images.unsplash.com/photo-1602002418082-a4443e081dd1?w=1200') THEN JSON_ARRAY('/images/catalog/phu-quoc-resort.webp') ELSE gallery_json END
        ELSE gallery_json END
WHERE slug = 'kinh-nghiem-du-lich-phu-quoc-tu-tuc' AND hero_image = 'https://images.unsplash.com/photo-1559628233-100c798642d4?w=1200';

UPDATE travel_guides
SET hero_image = '/images/catalog/japanese-sushi.webp',
    gallery_json = CASE
        WHEN gallery_json IS NULL OR TRIM(gallery_json) IN ('', '[]') THEN JSON_ARRAY('/images/catalog/japanese-rolls.webp', '/images/catalog/japanese-ramen.webp')
        WHEN JSON_VALID(gallery_json) THEN CASE WHEN CAST(gallery_json AS JSON) = JSON_ARRAY('https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=1200', 'https://images.unsplash.com/photo-1607301406259-dfb186e15de8?w=1200', 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=1200') THEN JSON_ARRAY('/images/catalog/japanese-rolls.webp', '/images/catalog/japanese-ramen.webp') ELSE gallery_json END
        ELSE gallery_json END
WHERE slug = 'top-10-mon-an-nhat-ban-phai-thu' AND hero_image = 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=1200';

UPDATE travel_guides
SET hero_image = '/images/catalog/ha-long-panorama.webp',
    gallery_json = CASE
        WHEN gallery_json IS NULL OR TRIM(gallery_json) IN ('', '[]') THEN JSON_ARRAY('/images/catalog/ha-long.webp')
        WHEN JSON_VALID(gallery_json) THEN CASE WHEN CAST(gallery_json AS JSON) = JSON_ARRAY('https://images.unsplash.com/photo-1528127269322-539801943592?w=1200', 'https://images.unsplash.com/photo-1573270689103-d7a4e42b6097?w=1200', 'https://images.unsplash.com/photo-1611689037015-1c1e5d8e6d2b?w=1200') THEN JSON_ARRAY('/images/catalog/ha-long.webp') ELSE gallery_json END
        ELSE gallery_json END
WHERE slug = 'lich-trinh-ha-long-4-ngay-3-dem' AND hero_image = 'https://images.unsplash.com/photo-1528127269322-539801943592?w=1200';

UPDATE travel_guides
SET hero_image = '/images/catalog/da-nang.webp',
    gallery_json = CASE
        WHEN gallery_json IS NULL OR TRIM(gallery_json) IN ('', '[]') THEN JSON_ARRAY('/images/catalog/golden-bridge.webp')
        WHEN JSON_VALID(gallery_json) THEN CASE WHEN CAST(gallery_json AS JSON) = JSON_ARRAY('https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=1200', 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=1200', 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200') THEN JSON_ARRAY('/images/catalog/golden-bridge.webp') ELSE gallery_json END
        ELSE gallery_json END
WHERE slug = 'chon-khach-san-da-nang-cho-gia-dinh' AND hero_image = 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=1200';

UPDATE travel_guides
SET hero_image = '/images/catalog/thai-temples.webp',
    gallery_json = CASE
        WHEN gallery_json IS NULL OR TRIM(gallery_json) IN ('', '[]') THEN JSON_ARRAY()
        WHEN JSON_VALID(gallery_json) THEN CASE WHEN CAST(gallery_json AS JSON) = JSON_ARRAY() THEN JSON_ARRAY() ELSE gallery_json END
        ELSE gallery_json END
WHERE slug = 'thai-lan-mua-nao-dep-nhat' AND hero_image = 'https://images.unsplash.com/photo-1528181304800-259b08848526?w=1200';

UPDATE travel_guides
SET hero_image = '/images/catalog/sapa-terraces.webp',
    gallery_json = CASE
        WHEN gallery_json IS NULL OR TRIM(gallery_json) IN ('', '[]') THEN JSON_ARRAY('/images/catalog/sapa.webp')
        WHEN JSON_VALID(gallery_json) THEN CASE WHEN CAST(gallery_json AS JSON) = JSON_ARRAY() THEN JSON_ARRAY('/images/catalog/sapa.webp') ELSE gallery_json END
        ELSE gallery_json END
WHERE slug = 'kinh-nghiem-du-lich-sapa-mua-lua' AND hero_image = 'https://images.unsplash.com/photo-1573270689103-d7a4e42b6097?w=1200';

UPDATE travel_guides
SET hero_image = '/images/catalog/coastal-checklist.webp',
    gallery_json = CASE
        WHEN gallery_json IS NULL OR TRIM(gallery_json) IN ('', '[]') THEN JSON_ARRAY()
        WHEN JSON_VALID(gallery_json) THEN CASE WHEN CAST(gallery_json AS JSON) = JSON_ARRAY() THEN JSON_ARRAY() ELSE gallery_json END
        ELSE gallery_json END
WHERE slug = 'checklist-hanh-ly-di-bien' AND hero_image = 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200';

UPDATE travel_guides
SET hero_image = '/images/catalog/nha-trang-fish-noodles.webp',
    gallery_json = CASE
        WHEN gallery_json IS NULL OR TRIM(gallery_json) IN ('', '[]') THEN JSON_ARRAY()
        WHEN JSON_VALID(gallery_json) THEN CASE WHEN CAST(gallery_json AS JSON) = JSON_ARRAY() THEN JSON_ARRAY() ELSE gallery_json END
        ELSE gallery_json END
WHERE slug = 'am-thuc-nha-trang-dac-san' AND hero_image = 'https://images.unsplash.com/photo-1559592411-9dfe8e89f06c?w=1200';

UPDATE travel_guides
SET hero_image = '/images/catalog/paris-schengen.webp',
    gallery_json = CASE
        WHEN gallery_json IS NULL OR TRIM(gallery_json) IN ('', '[]') THEN JSON_ARRAY()
        WHEN JSON_VALID(gallery_json) THEN CASE WHEN CAST(gallery_json AS JSON) = JSON_ARRAY() THEN JSON_ARRAY() ELSE gallery_json END
        ELSE gallery_json END
WHERE slug = 'visa-chau-au-schengen' AND hero_image = 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200';

UPDATE travel_guides
SET hero_image = '/images/catalog/ha-giang-pass.webp',
    gallery_json = CASE
        WHEN gallery_json IS NULL OR TRIM(gallery_json) IN ('', '[]') THEN JSON_ARRAY()
        WHEN JSON_VALID(gallery_json) THEN CASE WHEN CAST(gallery_json AS JSON) = JSON_ARRAY() THEN JSON_ARRAY() ELSE gallery_json END
        ELSE gallery_json END
WHERE slug = 'tour-ha-giang-xuyen-viet' AND hero_image = 'https://images.unsplash.com/photo-1527541493745-6f7c2fbbcf4d?w=1200';

UPDATE travel_guides
SET hero_image = '/images/catalog/bali-temple.webp',
    gallery_json = CASE
        WHEN gallery_json IS NULL OR TRIM(gallery_json) IN ('', '[]') THEN JSON_ARRAY()
        WHEN JSON_VALID(gallery_json) THEN CASE WHEN CAST(gallery_json AS JSON) = JSON_ARRAY() THEN JSON_ARRAY() ELSE gallery_json END
        ELSE gallery_json END
WHERE slug = 'kinh-nghiem-du-lich-bali' AND hero_image = 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1200';

UPDATE travel_guides
SET hero_image = '/images/catalog/hoi-an-old-town.webp',
    gallery_json = CASE
        WHEN gallery_json IS NULL OR TRIM(gallery_json) IN ('', '[]') THEN JSON_ARRAY('/images/catalog/hoi-an.webp')
        WHEN JSON_VALID(gallery_json) THEN CASE WHEN CAST(gallery_json AS JSON) = JSON_ARRAY() THEN JSON_ARRAY('/images/catalog/hoi-an.webp') ELSE gallery_json END
        ELSE gallery_json END
WHERE slug = 'pho-co-hoi-an-must-visit' AND hero_image = 'https://images.unsplash.com/photo-1573270689103-d7a4e42b6097?w=1200';

UPDATE destinations SET image_url = '/images/catalog/nha-trang.webp'
WHERE slug = 'nha-trang' AND image_url = 'https://res.cloudinary.com/knisavpl/image/upload/v1794157718/vintravel/destinations/vintravel_destinations_f0b189d3-3289-4aab-9d85-cf1b665c650d.jpg';

UPDATE destinations SET image_url = '/images/catalog/phu-quoc.webp'
WHERE slug = 'phu-quoc' AND image_url = 'https://res.cloudinary.com/knisavpl/image/upload/v1794157719/vintravel/destinations/vintravel_destinations_19a6554a-e9e7-490f-a5f0-83f424fbade9.jpg';

UPDATE destinations SET image_url = '/images/catalog/da-nang.webp'
WHERE slug = 'da-nang' AND image_url = 'https://res.cloudinary.com/knisavpl/image/upload/v1794157720/vintravel/destinations/vintravel_destinations_d4e8377c-de58-41ca-9955-f086c7b2ef49.jpg';

UPDATE destinations SET image_url = '/images/catalog/sapa-terraces.webp'
WHERE slug = 'sapa' AND image_url = 'https://res.cloudinary.com/knisavpl/image/upload/v1794157722/vintravel/destinations/vintravel_destinations_0a269285-fe84-40ae-9d9e-c13d75745e5c.jpg';

UPDATE destinations SET image_url = '/images/catalog/ha-long-panorama.webp'
WHERE slug = 'ha-long' AND image_url = 'https://res.cloudinary.com/knisavpl/image/upload/v1794157724/vintravel/destinations/vintravel_destinations_6cea317a-d07b-40f3-bc62-00233022be7e.jpg';

UPDATE banners SET image_url = '/images/catalog/ha-long-panorama.webp', link = CASE WHEN link = '/search?type=tour&location=Hạ Long' THEN '/search?type=activity&location=Hạ Long' ELSE link END
WHERE title = 'Khám phá Vịnh Hạ Long' AND image_url = 'https://res.cloudinary.com/knisavpl/image/upload/v1794157714/vintravel/banners/vintravel_banners_27939ace-33e1-4734-84c3-383dce307f66.jpg';

UPDATE banners SET image_url = '/images/catalog/phu-quoc.webp', subtitle = CASE WHEN subtitle = 'Ưu đãi lên đến 50%' THEN 'Khám phá tour biển đảo' ELSE subtitle END
WHERE title = 'Mùa hè rực rỡ' AND image_url = 'https://res.cloudinary.com/knisavpl/image/upload/v1794157715/vintravel/banners/vintravel_banners_03278520-b382-420d-ae09-1ad2f7d6d743.jpg';

UPDATE banners SET image_url = '/images/catalog/nha-trang.webp'
WHERE title = 'Tour Nha Trang 2026' AND image_url = 'https://res.cloudinary.com/knisavpl/image/upload/v1794157716/vintravel/banners/vintravel_banners_73e26d18-c736-41ab-9ec4-cc2228cebdb8.jpg';

UPDATE services SET images_json = JSON_ARRAY('/images/catalog/tan-son-nhat.webp')
WHERE slug = 'local-sample-airport-transfer'
  AND JSON_VALID(images_json)
  AND CAST(images_json AS JSON) = JSON_ARRAY('https://images.unsplash.com/photo-1761397300888-348e0dbdcc09?auto=format&fit=crop&w=1400&q=80');
