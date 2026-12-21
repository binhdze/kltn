# Local verification

Start MySQL, the Spring backend on port 4000 and Vite on port 5173.

`node scripts/seed-local-catalog.mjs` imports the existing sample catalog and articles into local MySQL using the test partner/admin accounts. It preserves existing records and skips previously imported slugs. These are development examples, not verified commercial inventory. The script refuses non-local API hosts.

`node scripts/check-public-flows.mjs` checks all service types and detail endpoints, articles, active promotions, user orders and support ownership. It creates one clearly marked test support ticket with a reply under user@test.com.

`node scripts/repair-local-seed-text.mjs` corrects known development labels imported with the wrong character encoding. It only targets the named seed records in the local vintravel-mysql container.

`npm run build` verifies the frontend; `mvn test` in server verifies the backend tests.
