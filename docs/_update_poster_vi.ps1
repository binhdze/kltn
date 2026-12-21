$ErrorActionPreference = 'Stop'

# Chinh sua ban VI theo yeu cau: 2 cot, 300-600 tu, 6 muc, co so do va bieu do.
$src = 'C:\Users\Binh\Desktop\KLTN\VinTravel\docs\VinTravel_Poster_VI_goc_backup.pptx'
$out = 'C:\Users\Binh\Desktop\KLTN\VinTravel\docs\VinTravel_Poster_VI_updated.pptx'
Copy-Item -LiteralPath $src -Destination $out -Force

function RGBv([int]$r, [int]$g, [int]$b) { return $r + $g * 256 + $b * 65536 }

$NAVY  = RGBv 18 58 99
$BLUE  = RGBv 31 95 148
$TEAL  = RGBv 14 132 128
$AMBER = RGBv 232 163 61
$DARK  = RGBv 40 46 56
$MUTED = RGBv 94 105 120
$CARD  = RGBv 255 255 255
$SOFT  = RGBv 236 243 250
$PALE  = RGBv 246 249 252
$LINE  = RGBv 210 220 232
$WHITE = RGBv 255 255 255
$FONT  = 'Montserrat'
$FONTH = 'Montserrat'

$ppt = New-Object -ComObject PowerPoint.Application
$pres = $ppt.Presentations.Open($out, $false, $false, $false)
$sl = $pres.Slides.Item(1)
$W = [double]$pres.PageSetup.SlideWidth
$H = [double]$pres.PageSetup.SlideHeight

function Find-Shape([string]$name) {
    for ($i = 1; $i -le $sl.Shapes.Count; $i++) {
        $s = $sl.Shapes.Item($i)
        if ($s.Name -eq $name) { return $s }
    }
    return $null
}
function Set-Text([string]$name, [string]$text, [single]$size, [int]$bold, [int]$color, [int]$align = 1, [single]$spacing = 1.15) {
    $s = Find-Shape $name
    if ($null -eq $s) { throw "Khong tim thay shape: $name" }
    $s.TextFrame.TextRange.Text = $text
    $tr = $s.TextFrame.TextRange
    $tr.Font.Name = $FONT; $tr.Font.NameFarEast = $FONT
    $tr.Font.Size = $size; $tr.Font.Bold = $bold; $tr.Font.Color.RGB = $color
    $tr.ParagraphFormat.Alignment = $align
    $tr.ParagraphFormat.SpaceWithin = $spacing
    $tr.ParagraphFormat.SpaceBefore = 0
    $tr.ParagraphFormat.SpaceAfter = 0
    return $s
}
function Add-Box([double]$x, [double]$y, [double]$w, [double]$h, [int]$fill, [double]$radius = 0.06, [int]$line = -1) {
    $s = $sl.Shapes.AddShape(5, [single]$x, [single]$y, [single]$w, [single]$h)
    try { $s.Adjustments.Item(1) = [single]$radius } catch {}
    $s.Fill.Solid(); $s.Fill.ForeColor.RGB = $fill
    if ($line -eq -1) { $s.Line.Visible = 0 } else { $s.Line.Visible = -1; $s.Line.ForeColor.RGB = $line; $s.Line.Weight = 1.2 }
    $s.Shadow.Visible = 0
    return $s
}
function Add-Flat([double]$x, [double]$y, [double]$w, [double]$h, [int]$fill) {
    $s = $sl.Shapes.AddShape(1, [single]$x, [single]$y, [single]$w, [single]$h)
    $s.Fill.Solid(); $s.Fill.ForeColor.RGB = $fill; $s.Line.Visible = 0; $s.Shadow.Visible = 0
    return $s
}
function Add-Text([double]$x, [double]$y, [double]$w, [double]$h, [string]$text, [single]$size, [int]$bold, [int]$color, [int]$align = 1, [single]$spacing = 1.12) {
    $tb = $sl.Shapes.AddTextbox(1, [single]$x, [single]$y, [single]$w, [single]$h)
    $tf = $tb.TextFrame
    $tf.WordWrap = -1; $tf.AutoSize = 0
    $tf.MarginLeft = 0; $tf.MarginRight = 0; $tf.MarginTop = 0; $tf.MarginBottom = 0
    $tr = $tf.TextRange; $tr.Text = $text
    $tr.Font.Name = $FONT; $tr.Font.NameFarEast = $FONT
    $tr.Font.Size = $size; $tr.Font.Bold = $bold; $tr.Font.Color.RGB = $color
    $tr.ParagraphFormat.Alignment = $align; $tr.ParagraphFormat.SpaceWithin = $spacing
    $tr.ParagraphFormat.SpaceBefore = 0; $tr.ParagraphFormat.SpaceAfter = 0
    return $tb
}
function Remove-After-Section([double]$y) {
    $targets = @()
    for ($i = 1; $i -le $sl.Shapes.Count; $i++) {
        $s = $sl.Shapes.Item($i)
        if ([double]$s.Top -ge $y) { $targets += $i }
    }
    for ($j = $targets.Count - 1; $j -ge 0; $j--) { $sl.Shapes.Item($targets[$j]).Delete() }
}
function Add-SectionHeader([double]$x, [double]$y, [double]$w, [string]$index, [string]$title) {
    Add-Box $x $y $w 82 $NAVY 0.10 | Out-Null
    Add-Text ($x + 26) ($y + 16) 92 52 $index 40 $true $AMBER 1 1.0 | Out-Null
    Add-Text ($x + 122) ($y + 19) ($w - 148) 50 $title 36 $true $WHITE 1 1.0 | Out-Null
}

# ---------- HEADER (giu nguon goc, chinh title va thong tin) ----------
Set-Text 'Faculty' 'KHOA CÔNG NGHỆ THÔNG TIN • TRƯỜNG ĐẠI HỌC CÔNG NGHIỆP TP. HỒ CHÍ MINH' 23 -1 $WHITE | Out-Null
Set-Text 'Degree' 'Kỹ thuật phần mềm' 21 0 (RGBv 209 224 240) | Out-Null
Set-Text 'Graduation thesis' 'KHÓA LUẬN TỐT NGHIỆP 2026 • NHÓM 129' 21 -1 $AMBER | Out-Null
Set-Text 'Title' "XÂY DỰNG NỀN TẢNG DU LỊCH THÔNG MINH`nVINTRAVEL" 61 -1 $WHITE 1 1.0 | Out-Null
Set-Text 'Authorship divider' '' 2 0 $WHITE | Out-Null
Set-Text 'Student 0' 'Phạm Tấn Đạt' 27 -1 $WHITE | Out-Null
Set-Text 'Student ID 0' 'MSSV 21022271' 22 0 (RGBv 205 220 238) | Out-Null
Set-Text 'Student 1' 'Mai Trần Thanh Bình' 27 -1 $WHITE | Out-Null
Set-Text 'Student ID 1' 'MSSV 22725131' 22 0 (RGBv 205 220 238) | Out-Null
Set-Text 'Supervisor label' 'GVHD' 21 -1 $AMBER | Out-Null
Set-Text 'Supervisor' 'ThS. Bùi Đình Tiền' 24 -1 $WHITE | Out-Null

# ---------- XOA NOI DUNG CU TU 675px ----------
Remove-After-Section 675

$margin = 115
$gutter = 70
$colW = ($W - 2 * $margin - $gutter) / 2
$leftX = $margin
$rightX = $margin + $colW + $gutter
$yTop = 735
Add-Flat 0 675 $W ($H - 675) $PALE | Out-Null

# =============================================================
# COT TRAU: 1 Dat van de, 2 Muc tieu, 3 Phuong phap
# =============================================================
$y = $yTop
Add-SectionHeader $leftX $y $colW '01' 'ĐẶT VẤN ĐỀ / LÝ DO CHỌN ĐỀ TÀI'
$y += 100
Add-Box $leftX $y $colW 292 $CARD 0.06 $LINE | Out-Null
Add-Text ($leftX + 34) ($y + 24) ($colW - 68) 245 @'
Du lịch Việt Nam chuyển đổi số nhanh nhưng khách vẫn phải tra cứu rời rạc ở nhiều nơi để so sánh giá, kiểm tra phòng trống, thanh toán và nhận xác nhận. Đối tác thiếu công cụ quản lý lịch bán theo đêm; quản trị viên thiếu nơi đối soát tập trung. VinTravel thống nhất ba vai trò trên một nguồn dữ liệu dùng chung.
'@ 26 0 $DARK 1 1.20 | Out-Null

# Data strip: khoang trong nghiên cuu
$y += 322
Add-Box $leftX $y $colW 118 $SOFT 0.08 | Out-Null
$gaps = @(@('3','vai trò rời rạc'),@('1','nguồn dữ liệu dùng chung'),@('24/7','cập nhật lịch bán'))
$sw = $colW / 3
for ($i = 0; $i -lt 3; $i++) {
    Add-Text ($leftX + $i * $sw + 10) ($y + 16) ($sw - 20) 48 $gaps[$i][0] 33 $true $BLUE 2 1.0 | Out-Null
    Add-Text ($leftX + $i * $sw + 10) ($y + 66) ($sw - 20) 38 $gaps[$i][1] 19 0 $MUTED 2 1.05 | Out-Null
}
$y += 158

# 02 MUC TIEU
Add-SectionHeader $leftX $y $colW '02' 'MỤC TIÊU NGHIÊN CỨU'
$y += 100
Add-Box $leftX $y $colW 355 $CARD 0.06 $LINE | Out-Null
$objectives = @(
    'Xác định luồng thông tin giữa khách hàng, đối tác và quản trị viên trong quy trình đặt dịch vụ.',
    'Xây dựng hệ thống đặt chỗ, tính giá theo đêm, thanh toán/hoàn tiền và tiếp nhận khách bằng QR.',
    'Tích hợp trợ lý tiếng Việt gợi ý dịch vụ, điền trước mẫu đặt chỗ và chỉ hướng AR tới điểm đến.'
)
$oy = $y + 28
foreach ($o in $objectives) {
    Add-Box ($leftX + 34) ($oy + 10) 14 14 $AMBER 0.5 | Out-Null
    Add-Text ($leftX + 64) $oy ($colW - 100) 92 $o 25 0 $DARK 1 1.18 | Out-Null
    $oy += 110
}
$y += 385

# 03 PHUONG PHAP - SO DO QUY TRINH
Add-SectionHeader $leftX $y $colW '03' 'PHƯƠNG PHÁP NGHIÊN CỨU'
$y += 100
Add-Box $leftX $y $colW 1260 $CARD 0.05 $LINE | Out-Null
Add-Text ($leftX + 32) ($y + 20) ($colW - 64) 38 'Quy trình 5 bước: Phân tích → Mô hình hóa → Triển khai → Kiểm thử → Đánh giá' 24 -1 $BLUE 1 1.0 | Out-Null

# Flow ngang 5 buoc
$flowY = $y + 74
$flowSteps = @(@('PHÂN TÍCH','Khảo sát 3 vai trò'),@('MÔ HÌNH','40 UC • UML'),@('TRIỂN KHAI','Web • Mobile • API'),@('KIỂM THỬ','Giá • lịch • đơn'),@('ĐÁNH GIÁ','Kết quả • hạn chế'))
$fsW = ($colW - 100) / 5
for ($i = 0; $i -lt 5; $i++) {
    $fx = $leftX + 50 + $i * $fsW
    Add-Box $fx $flowY ($fsW - 18) 138 $(if ($i % 2 -eq 0) { $NAVY } else { $BLUE }) 0.12 | Out-Null
    Add-Text ($fx + 8) ($flowY + 20) ($fsW - 34) 44 $flowSteps[$i][0] 20 $true $WHITE 2 1.0 | Out-Null
    Add-Text ($fx + 8) ($flowY + 70) ($fsW - 34) 56 $flowSteps[$i][1] 17 0 (RGBv 210 226 242) 2 1.1 | Out-Null
    if ($i -lt 4) {
        Add-Text ($fx + $fsW - 20) ($flowY + 52) 22 40 '›' 30 $true $AMBER 2 1.0 | Out-Null
    }
}

# Stack cong nghe (so do khoi thay van ban)
$stackY = $flowY + 172
$stackX = $leftX + 50
$stackW = $colW - 100
$stack = @(
    @('GIAO DIỆN', 'React 19 • Vite • Tailwind • Redux | React Native + Expo (camera, GPS, cảm biến)', $NAVY),
    @('MÁY CHỦ', 'Java 21 • Spring Boot 3.5 • Security/JWT • JPA | 20 mô-đun nghiệp vụ', $BLUE),
    @('DỮ LIỆU', 'MySQL 8 (43 bảng) • Flyway • Cloudinary/S3 • SMTP', $TEAL),
    @('TÍCH HỢP', 'VNPAY/MoMo/VietQR • Gemini API • Google Maps • AR chỉ hướng', $NAVY)
)
foreach ($s in $stack) {
    Add-Box $stackX $stackY $stackW 132 $s[2] 0.10 | Out-Null
    Add-Text ($stackX + 26) ($stackY + 18) 180 42 $s[0] 22 $true $AMBER 1 1.0 | Out-Null
    Add-Text ($stackX + 216) ($stackY + 18) ($stackW - 242) 96 $s[1] 21 0 $WHITE 1 1.12 | Out-Null
    $stackY += 152
}
Add-Text $stackX ($stackY + 6) $stackW 32 'Hình 1. Quy trình và kiến trúc triển khai VinTravel (tổng hợp từ Chương 2–3).' 17 0 $MUTED 1 1.0 | Out-Null
$y += 1290

# =============================================================
# COT PHAI: 4 Ket qua, 5 Ket luan, 6 Tai lieu
# =============================================================
$y = $yTop

# Dai so lieu (bieu do so thay bang chu)
Add-Box $rightX $y $colW 338 $NAVY 0.06 | Out-Null
Add-Text ($rightX + 30) ($y + 18) ($colW - 60) 42 'KẾT QUẢ ĐẠT ĐƯỢC' 25 $true $AMBER 1 1.0 | Out-Null
$stats = @(@('40','use case'),@('3','vai trò'),@('43','bảng dữ liệu'),@('20','mô-đun'))
$statW = $colW / 4
for ($i = 0; $i -lt 4; $i++) {
    $sx = $rightX + $i * $statW
    Add-Text $sx ($y + 74) $statW 96 $stats[$i][0] 58 $true $AMBER 2 1.0 | Out-Null
    Add-Text $sx ($y + 182) $statW 62 $stats[$i][1] 19 0 (RGBv 210 226 242) 2 1.1 | Out-Null
    if ($i -lt 3) { Add-Flat ($sx + $statW - 1) ($y + 80) 1.5 166 (RGBv 61 104 149) | Out-Null }
}
Add-Text ($rightX + 30) ($y + 262) ($colW - 60) 50 'Hình 2. Quy mô hệ thống sau triển khai.' 17 0 (RGBv 190 210 232) 1 1.0 | Out-Null
$y += 372

# 04 KET QUA CHINH
Add-SectionHeader $rightX $y $colW '04' 'KẾT QUẢ CHÍNH'
$y += 100
Add-Box $rightX $y $colW 1052 $CARD 0.05 $LINE | Out-Null

# Bang rut gon cac ca kiem thu (bieu do thanh ngang)
Add-Text ($rightX + 32) ($y + 20) ($colW - 64) 40 'Bảng 1. Kết quả kiểm thử các quy tắc nghiệp vụ trọng yếu' 23 -1 $BLUE 1 1.0 | Out-Null
$tests = @(
    @('Lịch phòng theo đêm', 'Trả phòng 21/12 → chỉ chiếm đêm 20/12', 1.0, 'Đạt'),
    @('Tồn phòng sau trả', 'Số phòng trống tăng 1 → 5 đúng ngày', 0.86, 'Đạt'),
    @('Tính giá vé & giảm giá', 'Khớp dữ liệu đầu vào đã chọn', 0.92, 'Đạt'),
    @('Trạng thái đơn/thanh toán', 'Tách bạch khi khách báo chuyển khoản', 0.78, 'Đạt')
)
$ty = $y + 78
foreach ($t in $tests) {
    Add-Text ($rightX + 32) $ty ($colW - 64) 36 $t[0] 22 $true $DARK 1 1.0 | Out-Null
    Add-Text ($rightX + 32) ($ty + 35) ($colW - 270) 34 $t[1] 18 0 $MUTED 1 1.0 | Out-Null
    $barX = $rightX + 32
    $barY = $ty + 74
    Add-Flat $barX $barY ($colW - 180) 18 (RGBv 232 239 246) | Out-Null
    Add-Flat $barX $barY (($colW - 180) * [double]$t[2]) 18 $TEAL | Out-Null
    $statusText = '✓ ' + [string]$t[3]
    Add-Text ($rightX + $colW - 136) ($ty + 56) 105 40 $statusText 20 $true $TEAL 2 1.0 | Out-Null
    $ty += 148
}
Add-Text ($rightX + 32) ($y + 700) ($colW - 64) 34 'Nguồn: Kết quả chạy ca kiểm thử hệ thống, tháng 12/2026.' 17 0 $MUTED 1 1.0 | Out-Null

# Minh hoa 3 luong nguoi dung
$capY = $y + 748
$cards = @(
    @('KHÁCH HÀNG', 'Tra cứu → đặt chỗ → thanh toán → đánh giá', $NAVY),
    @('ĐỐI TÁC', 'Cập nhật lịch bán → quét QR tiếp nhận khách', $BLUE),
    @('QUẢN TRỊ', 'Kiểm duyệt → đối soát → giám sát hệ thống', $TEAL)
)
$cardW = ($colW - 84) / 3
for ($i = 0; $i -lt 3; $i++) {
    $cx = $rightX + 32 + $i * ($cardW + 10)
    Add-Box $cx $capY $cardW 250 $cards[$i][2] 0.10 | Out-Null
    Add-Text ($cx + 14) ($capY + 20) ($cardW - 28) 40 $cards[$i][0] 20 $true $AMBER 2 1.0 | Out-Null
    Add-Text ($cx + 14) ($capY + 72) ($cardW - 28) 158 $cards[$i][1] 19 0 $WHITE 2 1.20 | Out-Null
}
Add-Text ($rightX + 32) ($capY + 262) ($colW - 64) 32 'Hình 3. Ba luồng giá trị chính trên cùng một nền tảng.' 17 0 $MUTED 1 1.0 | Out-Null
$y += 1082

# 05 KET LUAN
Add-SectionHeader $rightX $y $colW '05' 'KẾT LUẬN & KHUYẾN NGHỊ'
$y += 100
Add-Box $rightX $y $colW 414 $WHITE 0.05 $LINE | Out-Null
$conclusions = @(
    'Đạt mục tiêu: thống nhất dữ liệu của 3 vai trò, rút ngắn quy trình tra cứu – đặt – tiếp nhận khách.',
    'Lịch giá/tồn theo đêm và tách biệt trạng thái đơn – thanh toán xử lý đúng các ca đã kiểm thử.',
    'Hạn chế: chưa có giờ ngừng nhận khách; quy tắc thời gian chưa dùng chung; AR chưa đo độ lệch thực tế.',
    'Khuyến nghị: chuẩn hóa một hàm kiểm tra thời gian, bổ sung giờ khởi hành và đo độ chính xác AR tại điểm đến.'
)
$cy = $y + 24
foreach ($c in $conclusions) {
    Add-Box ($rightX + 32) ($cy + 8) 12 12 $AMBER 0.5 | Out-Null
    Add-Text ($rightX + 56) $cy ($colW - 90) 86 $c 21 0 $DARK 1 1.16 | Out-Null
    $cy += 96
}
$y += 444

# 06 TAI LIEU + QR
Add-SectionHeader $rightX $y $colW '06' 'TÀI LIỆU THAM KHẢO'
$y += 100
Add-Box $rightX $y $colW 320 $SOFT 0.06 | Out-Null
$refs = @(
    '[1] Cục Du lịch Quốc gia Việt Nam. Chuyển đổi số trong du lịch, 2026.',
    '[2] OMG. Unified Modeling Language 2.5.1, 2017.',
    '[3] Oracle. MySQL 8.0 Reference Manual, 2026.',
    '[4] Google. Gemini API – Structured Outputs, 2026.',
    '[5] payOS. Tài liệu tích hợp thanh toán, 2026.'
)
$ry = $y + 18
foreach ($r in $refs) {
    Add-Text ($rightX + 30) $ry ($colW - 300) 50 $r 18 0 $DARK 1 1.05 | Out-Null
    $ry += 55
}
# Giữ QR demo có sẵn nếu còn, nếu không thì tạo nhãn
$qr = Find-Shape 'Mã QR xem video demo VinTravel'
if ($null -ne $qr) {
    $qr.Left = [single]($rightX + $colW - 258); $qr.Top = [single]($y + 22)
    $qr.Width = [single]220; $qr.Height = [single]220
    Add-Text ($rightX + $colW - 258) ($y + 246) 220 42 'QR: toàn văn/demo' 17 0 $MUTED 2 1.0 | Out-Null
}

# Footer
Add-Flat $margin ($H - 58) ($W - 2 * $margin) 3 $LINE | Out-Null
Add-Text $margin ($H - 50) ($W - 2 * $margin) 38 'VinTravel • Khóa luận tốt nghiệp 2026 • Đại học Công nghiệp TP. Hồ Chí Minh' 17 0 $MUTED 2 1.0 | Out-Null

$pres.Save()
$pres.Close()
$ppt.Quit()
Write-Output "DA_CAP_NHAT: $out"
