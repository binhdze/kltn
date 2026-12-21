$baseUrl = "http://localhost:4000/api"

function Run-Test($name, $script) {
  try {
    $r = & $script
    $script:results += @{ name = $name; ok = $true; detail = $r }
    Write-Host "PASS  $name" -ForegroundColor Green
  } catch {
    $script:results += @{ name = $name; ok = $false; detail = "$($_.Exception.Message)" }
    Write-Host "FAIL  $name - $($_.Exception.Message)" -ForegroundColor Red
  }
}

$script:results = @()

function Login($email, $password) {
  $body = @{ identifier = $email; password = $password } | ConvertTo-Json
  $r = Invoke-WebRequest -UseBasicParsing -Uri "$baseUrl/auth/login" -Method POST -ContentType "application/json; charset=utf-8" -Body $body -TimeoutSec 8 -ErrorAction Stop
  $j = $r.Content | ConvertFrom-Json
  return $j.access_token
}

function AuthGet($path, $token) {
  $h = @{ Authorization = "Bearer $token" }
  $r = Invoke-WebRequest -UseBasicParsing -Uri "$baseUrl$path" -Method GET -Headers $h -TimeoutSec 8 -ErrorAction Stop
  return ($r.Content | ConvertFrom-Json)
}

function AuthPost($path, $token, $body) {
  $h = @{ Authorization = "Bearer $token" }
  $json = $body | ConvertTo-Json -Depth 8
  $r = Invoke-WebRequest -UseBasicParsing -Uri "$baseUrl$path" -Method POST -Headers $h -ContentType "application/json; charset=utf-8" -Body $json -TimeoutSec 12 -ErrorAction Stop
  return ($r.Content | ConvertFrom-Json)
}

function AuthPut($path, $token, $body) {
  $h = @{ Authorization = "Bearer $token" }
  $json = $body | ConvertTo-Json -Depth 8
  $r = Invoke-WebRequest -UseBasicParsing -Uri "$baseUrl$path" -Method PUT -Headers $h -ContentType "application/json; charset=utf-8" -Body $json -TimeoutSec 12 -ErrorAction Stop
  return ($r.Content | ConvertFrom-Json)
}

function AuthDelete($path, $token) {
  $h = @{ Authorization = "Bearer $token" }
  Invoke-WebRequest -UseBasicParsing -Uri "$baseUrl$path" -Method DELETE -Headers $h -TimeoutSec 8 -ErrorAction Stop | Out-Null
}

function PublicGet($path) {
  $r = Invoke-WebRequest -UseBasicParsing -Uri "$baseUrl$path" -Method GET -TimeoutSec 8 -ErrorAction Stop
  return ($r.Content | ConvertFrom-Json)
}

Write-Host "`n========== PHASE 1: AUTH ==========" -ForegroundColor Cyan

$adminToken = Login "admin@test.com" "123456"
Run-Test "1.1 Admin login" { "token_len=$($adminToken.Length)" }

$partnerToken = Login "partner@test.com" "123456"
Run-Test "1.2 Partner login" { "token_len=$($partnerToken.Length)" }

$userToken = Login "user@test.com" "123456"
Run-Test "1.3 User login" { "token_len=$($userToken.Length)" }

Write-Host "`n========== PHASE 2: PUBLIC CATALOG ==========" -ForegroundColor Cyan

$destinations = PublicGet "/destinations"
Run-Test "2.1 GET /destinations" { "$($destinations.Count) items" }

$banners = PublicGet "/banners"
Run-Test "2.2 GET /banners" { "$($banners.Count) items" }

$services = PublicGet "/services"
Run-Test "2.3 GET /services" { "$($services.Count) items" }

$promotions = PublicGet "/promotions"
Run-Test "2.4 GET /promotions" { "$($promotions.Count) items" }

$featured = PublicGet "/services/featured"
Run-Test "2.5 GET /services/featured" { "$($featured.Count) items" }

$guides = PublicGet "/guides"
Run-Test "2.6 GET /guides" { "$($guides.Count) items" }

$addons = PublicGet "/addon-services"
Run-Test "2.7 GET /addon-services" { "$($addons.Count) items" }

$voucher = PublicGet "/vouchers/check?code=CMR-VINTRAVEL"
Run-Test "2.8 GET /vouchers/check" { "code=$($voucher.code)" }

Write-Host "`n========== PHASE 3: ADMIN CRUD ==========" -ForegroundColor Cyan

$destinationsAdmin = AuthGet "/admin/destinations" $adminToken
Run-Test "3.1 GET /admin/destinations" { "$($destinationsAdmin.Count) items" }

$newDest = @{
  name = "Test Da Lat $(Get-Random)"
  slug = "test-da-lat-$(Get-Random)"
  region = "Mien Trung"
  country = "Viet Nam"
  imageUrl = "https://images.unsplash.com/photo-test?w=800"
  description = "Thanh pho ngan hoa Da Lat - mo ta tieng Viet co dau"
  displayOrder = 99
  active = $true
}
$createdDest = AuthPost "/admin/destinations" $adminToken $newDest
Run-Test "3.2 POST /admin/destinations" { "id=$($createdDest.id) name=$($createdDest.name)" }

$updatedDest = @{
  name = "Da Lat Updated $(Get-Random)"
  slug = $createdDest.slug
  region = "Mien Trung"
  country = "Viet Nam"
  imageUrl = "https://images.unsplash.com/photo-dalat-upd?w=800"
  description = "Cap nhat mo ta Da Lat"
  displayOrder = 99
  active = $true
}
$updResp = AuthPut "/admin/destinations/$($createdDest.publicId)" $adminToken $updatedDest
Run-Test "3.3 PUT /admin/destinations/{id}" { "name=$($updResp.name)" }

AuthDelete "/admin/destinations/$($createdDest.publicId)" $adminToken
Run-Test "3.4 DELETE /admin/destinations/{id}" { "deleted=$($createdDest.publicId)" }

$promotionsAdmin = AuthGet "/admin/promotions" $adminToken
Run-Test "3.5 GET /admin/promotions" { "$($promotionsAdmin.Count) items" }

$newPromo = @{
  title = "Khuyen mai Test $(Get-Random)"
  subtitle = "Giam gia dac biet mua he"
  imageUrl = "https://images.unsplash.com/photo-promo?w=800"
  link = "/search?type=tour"
  badge = "TEST 50%"
  displayOrder = 99
  active = $true
}
$createdPromo = AuthPost "/admin/promotions" $adminToken $newPromo
Run-Test "3.6 POST /admin/promotions" { "id=$($createdPromo.id) title=$($createdPromo.title)" }

$updatedPromo = @{
  title = "Khuyen mai Updated $(Get-Random)"
  subtitle = "Updated subtitle"
  imageUrl = "https://images.unsplash.com/photo-promo-upd?w=800"
  link = "/search?type=tour"
  badge = "UPD 30%"
  displayOrder = 99
  active = $true
}
AuthPut "/admin/promotions/$($createdPromo.publicId)" $adminToken $updatedPromo
Run-Test "3.7 PUT /admin/promotions/{id}" { "updated=$($updatedPromo.title)" }

AuthDelete "/admin/promotions/$($createdPromo.publicId)" $adminToken
Run-Test "3.8 DELETE /admin/promotions/{id}" { "deleted=$($createdPromo.publicId)" }

$addonsAdmin = AuthGet "/admin/addon-services" $adminToken
Run-Test "3.9 GET /admin/addon-services" { "$($addonsAdmin.Count) items" }

$newAddon = @{
  name = "Dich vu Test $(Get-Random)"
  nameEn = "Test service"
  slug = "test-dv-$(Get-Random)"
  shortDescription = "Mo ta ngan tieng Viet"
  description = "Mo ta chi tiet - Dua don san bay Noi Bai voi xe 4-7 cho"
  icon = "car"
  imageUrl = "https://images.unsplash.com/photo-addon?w=800"
  category = "transport"
  pricingUnit = "per_booking"
  price = 350000
  maxPrice = 600000
  durationMinutes = 45
  featured = $true
  active = $true
  displayOrder = 99
}
$createdAddon = AuthPost "/admin/addon-services" $adminToken $newAddon
Run-Test "3.10 POST /admin/addon-services" { "id=$($createdAddon.id) name=$($createdAddon.name)" }

$updatedAddon = @{
  name = "Dich vu Updated $(Get-Random)"
  nameEn = "Updated service"
  shortDescription = "Updated short"
  description = "Updated description - chi tiet"
  icon = "car"
  imageUrl = "https://images.unsplash.com/photo-addon-upd?w=800"
  category = "transport"
  pricingUnit = "per_booking"
  price = 400000
  maxPrice = 700000
  durationMinutes = 60
  featured = $true
  active = $true
  displayOrder = 99
}
AuthPut "/admin/addon-services/$($createdAddon.publicId)" $adminToken $updatedAddon
Run-Test "3.11 PUT /admin/addon-services/{id}" { "updated=$($updatedAddon.name)" }

AuthDelete "/admin/addon-services/$($createdAddon.publicId)" $adminToken
Run-Test "3.12 DELETE /admin/addon-services/{id}" { "deleted=$($createdAddon.publicId)" }

$newService = @{
  name = "Tour Test $(Get-Random)"
  slug = "test-tour-$(Get-Random)"
  description = "Mo ta tour Da Nang - Hoi An - Hue - 3 ngay 2 dem"
  shortDescription = "Tour ngan tieng Viet"
  type = "tour"
  basePrice = 1500000
  duration = 3
  location = "Da Nang"
  rating = 4.5
  reviewCount = 0
  featured = $false
  status = "active"
  active = $true
  displayOrder = 99
  imagesJson = "[]"
  amenitiesJson = "[]"
  includesJson = "[]"
  tagsJson = "[]"
}
$createdService = AuthPost "/admin/services" $adminToken $newService
Run-Test "3.13 POST /admin/services" { "id=$($createdService.id) name=$($createdService.name)" }

$servicesRefreshed = PublicGet "/services"
$found = $servicesRefreshed | Where-Object { $_.publicId -eq $createdService.publicId } | Select-Object -First 1
Run-Test "3.14 Admin service visible publicly" {
  if ($found) { "found: $($found.name)" } else { throw "not found in public list" }
}

$updatedService = @{
  name = "Tour Da Nang Updated $(Get-Random)"
  slug = $createdService.slug
  description = "Updated mo ta tour"
  shortDescription = "Updated short"
  type = "tour"
  basePrice = 1800000
  duration = 4
  location = "Da Nang"
  rating = 4.6
  reviewCount = 0
  featured = $false
  status = "active"
  active = $true
  displayOrder = 99
  imagesJson = "[]"
  amenitiesJson = "[]"
  includesJson = "[]"
  tagsJson = "[]"
}
AuthPut "/admin/services/$($createdService.publicId)" $adminToken $updatedService
Run-Test "3.15 PUT /admin/services/{id}" { "updated=$($updatedService.name)" }

AuthDelete "/admin/services/$($createdService.publicId)" $adminToken
Run-Test "3.16 DELETE /admin/services/{id}" { "deleted=$($createdService.publicId)" }

$bannersAdmin = AuthGet "/admin/banners" $adminToken
Run-Test "3.17 GET /admin/banners" { "$($bannersAdmin.Count) items" }

$newBanner = @{
  title = "Banner Test $(Get-Random)"
  subtitle = "Phu de tieng Viet"
  imageUrl = "https://images.unsplash.com/photo-banner?w=1920"
  link = "/search?type=tour"
  displayOrder = 99
  active = $true
}
$createdBanner = AuthPost "/admin/banners" $adminToken $newBanner
Run-Test "3.18 POST /admin/banners" { "id=$($createdBanner.id) title=$($createdBanner.title)" }

$updatedBanner = @{
  title = "Banner Updated $(Get-Random)"
  subtitle = "Updated phu de"
  imageUrl = "https://images.unsplash.com/photo-banner-upd?w=1920"
  link = "/search?type=tour"
  displayOrder = 99
  active = $true
}
AuthPut "/admin/banners/$($createdBanner.publicId)" $adminToken $updatedBanner
Run-Test "3.19 PUT /admin/banners/{id}" { "updated=$($updatedBanner.title)" }

AuthDelete "/admin/banners/$($createdBanner.publicId)" $adminToken
Run-Test "3.20 DELETE /admin/banners/{id}" { "deleted=$($createdBanner.publicId)" }

$guidesAdmin = AuthGet "/admin/guides" $adminToken
Run-Test "3.21 GET /admin/guides" { "$($guidesAdmin.Count) items" }

$auditLogs = AuthGet "/admin/audit-logs" $adminToken
Run-Test "3.22 GET /admin/audit-logs" { "$($auditLogs.Count) logs" }

$dash = AuthGet "/admin/dashboard" $adminToken
Run-Test "3.23 GET /admin/dashboard" { "keys=$($dash.PSObject.Properties.Name -join ',')" }

$usersAdmin = AuthGet "/admin/users" $adminToken
Run-Test "3.24 GET /admin/users" { "$($usersAdmin.Count) users" }

Write-Host "`n========== PHASE 4: PARTNER CRUD ==========" -ForegroundColor Cyan

$myServices = AuthGet "/partner/services" $partnerToken
Run-Test "4.1 GET /partner/services" { "$($myServices.Count) items" }

$partnerSvc = @{
  name = "Partner Tour $(Get-Random)"
  slug = "partner-tour-$(Get-Random)"
  description = "Partner mo ta tour Phu Quoc - 4 ngay 3 dem"
  shortDescription = "Tour Phu Quoc"
  type = "tour"
  basePrice = 2500000
  duration = 4
  location = "Phu Quoc"
  status = "active"
  active = $true
  displayOrder = 50
  imagesJson = "[]"
  amenitiesJson = "[]"
  includesJson = "[]"
  tagsJson = "[]"
  rating = 0
  reviewCount = 0
  featured = $false
  discountPercent = 0
}
$createdPartnerSvc = AuthPost "/partner/services" $partnerToken $partnerSvc
Run-Test "4.2 POST /partner/services" { "id=$($createdPartnerSvc.id) name=$($createdPartnerSvc.name)" }

$publicSvcs = PublicGet "/services"
$foundPartner = $publicSvcs | Where-Object { $_.publicId -eq $createdPartnerSvc.publicId } | Select-Object -First 1
Run-Test "4.3 Partner service visible publicly" {
  if ($foundPartner) { "found: $($foundPartner.name)" } else { throw "not found" }
}

$updPartnerSvc = @{
  name = "Partner Tour Updated $(Get-Random)"
  slug = $createdPartnerSvc.slug
  description = "Updated partner tour"
  shortDescription = "Updated short"
  type = "tour"
  basePrice = 2800000
  duration = 5
  location = "Phu Quoc"
  status = "active"
  active = $true
  displayOrder = 50
  imagesJson = "[]"
  amenitiesJson = "[]"
  includesJson = "[]"
  tagsJson = "[]"
  rating = 0
  reviewCount = 0
  featured = $false
  discountPercent = 0
}
AuthPut "/partner/services/$($createdPartnerSvc.publicId)" $partnerToken $updPartnerSvc
Run-Test "4.4 PUT /partner/services/{id}" { "updated=$($updPartnerSvc.name)" }

AuthDelete "/partner/services/$($createdPartnerSvc.publicId)" $partnerToken
Run-Test "4.5 DELETE /partner/services/{id}" { "deleted=$($createdPartnerSvc.publicId)" }

$partnerOrders = AuthGet "/partner/orders" $partnerToken
Run-Test "4.6 GET /partner/orders" { "$($partnerOrders.Count) orders" }

$partnerDash = AuthGet "/partner/dashboard" $partnerToken
Run-Test "4.7 GET /partner/dashboard" { "keys=$($partnerDash.PSObject.Properties.Name -join ',')" }

Write-Host "`n========== PHASE 5: ROLE-BASED AUTHORIZATION ==========" -ForegroundColor Cyan

function Expect-Status($path, $token, $expectedStatus) {
  try {
    Invoke-WebRequest -UseBasicParsing -Uri "$baseUrl$path" -Method GET -Headers @{ Authorization = "Bearer $token" } -TimeoutSec 6 -ErrorAction Stop | Out-Null
    throw "expected $expectedStatus but got 200"
  } catch {
    $code = $_.Exception.Response.StatusCode.value__
    if ($code -eq $expectedStatus) { "status=$code" } else { throw "got $code expected $expectedStatus" }
  }
}

Run-Test "5.1 User blocked from /admin/users" { Expect-Status "/admin/users" $userToken 403 }
Run-Test "5.2 User blocked from /partner/services" { Expect-Status "/partner/services" $userToken 403 }
Run-Test "5.3 Partner blocked from /admin/users" { Expect-Status "/admin/users" $partnerToken 403 }
Run-Test "5.4 Admin gets partner list (empty or 403)" {
  $h = @{ Authorization = "Bearer $adminToken" }
  try {
    Invoke-WebRequest -UseBasicParsing -Uri "$baseUrl/partner/services" -Method GET -Headers $h -TimeoutSec 6 -ErrorAction Stop | Out-Null
    "ok=200"
  } catch {
    $code = $_.Exception.Response.StatusCode.value__
    if ($code -eq 403) { "ok=403 (admin not associated with a Partner account)" } else { throw "got $code" }
  }
}
Run-Test "5.5 Anonymous blocked from /admin/users" { Expect-Status "/admin/users" $null 403 }

Write-Host "`n========== PHASE 6: VIETNAMESE UNICODE ==========" -ForegroundColor Cyan

$v = PublicGet "/destinations"
Run-Test "6.1 Destinations return data" { "$($v.Count) items, sample=$($v[0].name)" }

$s = PublicGet "/services"
Run-Test "6.2 Services return data" { "$($s.Count) items, sample=$($s[0].name)" }

Write-Host "`n========== TEST SUITE COMPLETE ==========" -ForegroundColor Cyan

$okCount = ($script:results | Where-Object { $_.ok }).Count
$failCount = ($script:results | Where-Object { -not $_.ok }).Count
Write-Host "`nResults: $okCount passed, $failCount failed (total $($script:results.Count))"

if ($failCount -gt 0) {
  Write-Host "`nFailed tests:" -ForegroundColor Red
  foreach ($t in $script:results | Where-Object { -not $_.ok }) {
    Write-Host "  FAIL  $($t.name): $($t.detail)" -ForegroundColor Red
  }
}
