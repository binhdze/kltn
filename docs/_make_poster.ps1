# =============================================================
# Poster khoa luan A0 (doc) - VinTravel
# Ban 2: them logo truong, them anh giao dien, bo phan ket qua kiem thu
# =============================================================
$ErrorActionPreference = 'Stop'

function RGBv([int]$r, [int]$g, [int]$b) { return $r + $g * 256 + $b * 65536 }

$CLR_PRIMARY = RGBv 18 58 99      # navy dam
$CLR_ACCENT  = RGBv 232 163 61    # amber
$CLR_DARK    = RGBv 40 46 56
$CLR_MUTED   = RGBv 100 110 124
$CLR_LIGHT   = RGBv 245 247 250
$CLR_CARD    = RGBv 255 255 255
$CLR_LINE    = RGBv 214 222 232
$CLR_WHITE   = RGBv 255 255 255
$CLR_SOFT    = RGBv 234 241 249

$FONT  = 'Segoe UI'
$FONTH = 'Segoe UI Semibold'

$DOCS = 'C:\Users\Binh\Desktop\KLTN\VinTravel\docs'
$LOGO = Join-Path $DOCS 'Logo chính thức.png'
$MEDIA = Join-Path $DOCS 'poster_media'

$ppt = New-Object -ComObject PowerPoint.Application
$pres = $ppt.Presentations.Add()

$W = 2384.0   # 84.1 cm
$H = 3370.0   # 118.9 cm
$pres.PageSetup.SlideWidth  = $W
$pres.PageSetup.SlideHeight = $H

$slide = $pres.Slides.Add(1, 12)   # 12 = ppLayoutBlank

# -------------------------------------------------------------
# Helper: textbox co dinh kich thuoc
# -------------------------------------------------------------
function Add-Text($x, $y, $w, $h, $text, $size, $bold, $color, $font, $align, $spaceAfter) {
    $tb = $slide.Shapes.AddTextbox(1, $x, $y, $w, $h)
    $tf = $tb.TextFrame
    $tf.WordWrap = -1
    $tf.AutoSize = 0
    $tf.MarginLeft = 0; $tf.MarginRight = 0; $tf.MarginTop = 0; $tf.MarginBottom = 0
    $tr = $tf.TextRange
    $tr.Text = $text
    $tr.Font.Name = $font
    $tr.Font.NameFarEast = $font
    $tr.Font.Size = $size
    $tr.Font.Bold = $(if ($bold) { -1 } else { 0 })
    $tr.Font.Color.RGB = $color
    $tr.ParagraphFormat.Alignment = $align
    $tr.ParagraphFormat.SpaceWithin = 1.12
    if ($null -ne $spaceAfter) { $tr.ParagraphFormat.SpaceAfter = $spaceAfter }
    # PowerPoint thu chieu cao textbox sau khi gan chu -> dat lai kich thuoc
    $tb.Width = [single]$w
    $tb.Height = [single]$h
    return $tb
}

function Add-Box($x, $y, $w, $h, $fill, $radius) {
    $s = $slide.Shapes.AddShape(5, $x, $y, $w, $h)   # 5 = rounded rectangle
    if ($null -ne $radius) { try { $s.Adjustments.Item(1) = $radius } catch {} }
    $s.Fill.Solid()
    $s.Fill.ForeColor.RGB = $fill
    $s.Line.Visible = 0
    $s.Shadow.Visible = 0
    return $s
}

function Add-Flat($x, $y, $w, $h, $fill) {
    $s = $slide.Shapes.AddShape(1, $x, $y, $w, $h)   # 1 = rectangle
    $s.Fill.Solid()
    $s.Fill.ForeColor.RGB = $fill
    $s.Line.Visible = 0
    $s.Shadow.Visible = 0
    return $s
}

# Dat anh vao o co dinh, cat bot cho dung ty le (khong lam meo anh)
function Add-Photo($path, $x, $y, $cellW, $cellH) {
    $pic = $slide.Shapes.AddPicture($path, 0, -1, $x, $y, $cellW, $cellH)
    $origW = [double]$pic.PictureFormat.Crop.PictureWidth
    $origH = [double]$pic.PictureFormat.Crop.PictureHeight
    $aOrig = $origW / $origH
    $aCell = $cellW / $cellH
    if ($aOrig -gt $aCell) {
        $c = (1 - ($aCell / $aOrig)) / 2
        $pic.PictureFormat.CropLeft = [single]($c * $origW)
        $pic.PictureFormat.CropRight = [single]($c * $origW)
    }
    elseif ($aOrig -lt $aCell) {
        $c = (1 - ($aOrig / $aCell)) / 2
        $pic.PictureFormat.CropTop = [single]($c * $origH)
        $pic.PictureFormat.CropBottom = [single]($c * $origH)
    }
    $pic.Line.Visible = -1
    $pic.Line.ForeColor.RGB = $CLR_LINE
    $pic.Line.Weight = 1.5
    return $pic
}

# =============================================================
# Nen
# =============================================================
Add-Flat 0 0 $W $H $CLR_LIGHT | Out-Null

# =============================================================
# HEADER
# =============================================================
$headH = 540
Add-Flat 0 0 $W $headH $CLR_PRIMARY | Out-Null
Add-Flat 0 ($headH - 14) $W 14 $CLR_ACCENT | Out-Null

# Logo truong (PNG nen trong suot, ty le 3.51:1)
$logoH = 110
$logoW = $logoH * 3.51
$slide.Shapes.AddPicture($LOGO, 0, -1, 100, 36, $logoW, $logoH) | Out-Null

$textX = 100 + $logoW + 46
Add-Text $textX 46 1200 40 'TRƯỜNG ĐẠI HỌC CÔNG NGHIỆP TP. HỒ CHÍ MINH' 26 $false (RGBv 200 216 236) $FONT 1 0 | Out-Null
Add-Text $textX 92 1200 40 'KHOA CÔNG NGHỆ THÔNG TIN' 26 $true $CLR_ACCENT $FONTH 1 0 | Out-Null

Add-Text 100 170 ($W - 200) 140 'XÂY DỰNG NỀN TẢNG DU LỊCH THÔNG MINH VINTRAVEL' 78 $true $CLR_WHITE $FONTH 1 0 | Out-Null
Add-Text 100 318 ($W - 200) 50 'An Intelligent Tourism Platform' 36 $false (RGBv 200 216 236) $FONT 1 0 | Out-Null

Add-Text 100 390 1300 46 'Phạm Tấn Đạt  ·  Mai Trần Thanh Bình' 32 $true $CLR_WHITE $FONTH 1 0 | Out-Null
Add-Text 100 440 1300 44 'Ngành: Kỹ thuật phần mềm  ·  GVHD: ThS. Bùi Đình Tiền' 28 $false (RGBv 200 216 236) $FONT 1 0 | Out-Null
Add-Text ($W - 900) 390 800 46 'TP. Hồ Chí Minh, tháng 12 năm 2026' 26 $false (RGBv 200 216 236) $FONT 3 0 | Out-Null
Add-Text ($W - 900) 440 800 44 'Khóa luận tốt nghiệp' 26 $true $CLR_ACCENT $FONTH 3 0 | Out-Null

# =============================================================
# BO CUC 2 COT
# =============================================================
$margin = 100
$gutter = 86
$colW = ($W - 2 * $margin - $gutter) / 2
$leftX = $margin
$rightX = $margin + $colW + $gutter
$topY = $headH + 90

function Add-Section($x, $y, $w, $title, $body, $bodyH, $bullet) {
    $cardH = 78 + $bodyH + 34
    Add-Box $x $y $w $cardH $CLR_CARD 0.04 | Out-Null

    $tab = $slide.Shapes.AddShape(5, $x, $y, $w, 78)
    $tab.Adjustments.Item(1) = 0.16
    $tab.Fill.Solid()
    $tab.Fill.ForeColor.RGB = $CLR_PRIMARY
    $tab.Line.Visible = 0
    $tab.Shadow.Visible = 0

    Add-Text ($x + 34) ($y + 20) ($w - 68) 44 $title 34 $true $CLR_WHITE $FONTH 1 0 | Out-Null
    Add-Text ($x + 34) ($y + 78 + 24) ($w - 68) $bodyH $body 25 $false $CLR_DARK $FONT 1 $(if ($bullet) { 12 } else { 0 }) | Out-Null

    return ($y + $cardH)
}

# =============================================================
# COT TRAI
# =============================================================
$y = $topY

$bv = @"
Du lịch Việt Nam đang chuyển đổi số mạnh mẽ [1]. Khách phải tra cứu nhiều nơi để so sánh giá, kiểm tra phòng trống, thanh toán và nhận xác nhận. Đối tác thiếu công cụ quản lý lịch bán theo đêm và tiếp nhận khách. Quản trị viên thiếu nơi đối soát tập trung.

VinTravel đưa cả ba nhóm vào một nền tảng dùng chung dữ liệu, thay vì các công cụ rời rạc.
"@
$y = (Add-Section $leftX $y $colW 'ĐẶT VẤN ĐỀ' $bv 300 $false) + 46

$muctieu = @"
•  Xác định thông tin khách hàng, đối tác, quản trị viên cần trao đổi khi đặt dịch vụ du lịch.
•  Mô hình hóa use case, lớp nghiệp vụ và các bảng dữ liệu của hệ thống.
•  Xây dựng chức năng đặt chỗ, thanh toán, hoàn tiền, đánh giá, hỗ trợ và tiếp nhận khách bằng mã QR.
•  Tích hợp trợ lý tiếng Việt gợi ý dịch vụ theo ngân sách, ngày đi và chuyển sang mẫu đặt chỗ.
•  Kiểm thử các quy tắc tính giá, lịch phòng, ngày sử dụng và trạng thái đơn.
"@
$y = (Add-Section $leftX $y $colW 'MỤC TIÊU NGHIÊN CỨU' $muctieu 380 $true) + 46

$pp = @"
Web: React 19 · Vite · Tailwind CSS · Redux Toolkit
Di động: React Native · Expo (camera, cảm biến, vị trí)
Máy chủ: Java 21 · Spring Boot 3.5 · Spring Security · JWT · JPA
Dữ liệu: MySQL 8 · Flyway
Tích hợp: Cloudinary/AWS S3 · SMTP · VNPAY, MoMo, VietQR · Gemini API
"@

# --- The cong nghe co logo ---
$techTextH = 170
$tlCell = 110
$tlW = 88
$tlH = 88
$tlCapH = 22
$tlCols = 5
$tlGapY = 20
$tlRows = 2
$tlGridW = $tlCols * $tlCell
$tlGridH = $tlRows * ($tlH + $tlCapH) + ($tlRows - 1) * $tlGapY
$techH = 78 + $techTextH + 12 + $tlGridH + 30

Add-Box $leftX $y $colW $techH $CLR_CARD 0.04 | Out-Null
$tab = $slide.Shapes.AddShape(5, $leftX, $y, $colW, 78)
$tab.Adjustments.Item(1) = 0.16
$tab.Fill.Solid(); $tab.Fill.ForeColor.RGB = $CLR_PRIMARY
$tab.Line.Visible = 0; $tab.Shadow.Visible = 0
Add-Text ($leftX + 34) ($y + 20) ($colW - 68) 44 'PHƯƠNG PHÁP VÀ CÔNG NGHỆ' 34 $true $CLR_WHITE $FONTH 1 0 | Out-Null
Add-Text ($leftX + 34) ($y + 96) ($colW - 68) $techTextH $pp 22 $false $CLR_DARK $FONT 1 0 | Out-Null

$techLogos = @(
    @('react', 'React'),
    @('vite', 'Vite'),
    @('tailwindcss', 'Tailwind'),
    @('typescript', 'TypeScript'),
    @('nodedotjs', 'Node.js'),
    @('springboot', 'Spring Boot'),
    @('openjdk', 'Java 21'),
    @('mysql', 'MySQL 8'),
    @('docker', 'Docker'),
    @('googlegemini', 'Gemini AI')
)
$gridX = $leftX + ($colW - $tlGridW) / 2
$gridY = $y + 78 + $techTextH + 12
for ($i = 0; $i -lt $techLogos.Count; $i++) {
    $r = [math]::Floor($i / $tlCols)
    $c = $i % $tlCols
    $cx = $gridX + $c * $tlCell + ($tlCell - $tlW) / 2
    $cy = $gridY + $r * ($tlH + $tlCapH + $tlGapY)
    $logoPath = Join-Path $DOCS ("poster_logos\" + $techLogos[$i][0] + ".png")
    if (Test-Path $logoPath) {
        $slide.Shapes.AddPicture($logoPath, 0, -1, $cx, $cy, $tlW, $tlH) | Out-Null
    }
    Add-Text ($gridX + $c * $tlCell) ($cy + $tlH + 4) $tlCell $tlCapH $techLogos[$i][1] 17 $false $CLR_MUTED $FONT 2 0 | Out-Null
}
$y += $techH + 46

# --- So do kien truc rut gon ---
$archH = 1030
$archY = $y
Add-Box $leftX $archY $colW $archH $CLR_CARD 0.04 | Out-Null
$tab = $slide.Shapes.AddShape(5, $leftX, $archY, $colW, 78)
$tab.Adjustments.Item(1) = 0.16
$tab.Fill.Solid(); $tab.Fill.ForeColor.RGB = $CLR_PRIMARY
$tab.Line.Visible = 0; $tab.Shadow.Visible = 0
Add-Text ($leftX + 34) ($archY + 20) ($colW - 68) 44 'KIẾN TRÚC HỆ THỐNG' 34 $true $CLR_WHITE $FONTH 1 0 | Out-Null

$boxW = $colW - 120
$boxX = $leftX + 60
$by = $archY + 110
$arch = @(
    @('TẦNG TRÌNH BÀY', 'React SPA (web)  ·  React Native + Expo (di động)'),
    @('TẦNG TRUY CẬP', 'Nginx phục vụ SPA  ·  REST API /api  ·  CORS, HTTPS'),
    @('TẦNG ỨNG DỤNG', 'Spring Boot: bảo mật JWT, 20 mô-đun nghiệp vụ, JPA'),
    @('TẦNG DỮ LIỆU', 'MySQL 8 (43 bảng)  ·  Flyway'),
    @('DỊCH VỤ NGOÀI', 'S3/Cloudinary  ·  SMTP  ·  Cổng thanh toán  ·  Gemini')
)
foreach ($a in $arch) {
    $b = $slide.Shapes.AddShape(5, $boxX, $by, $boxW, 140)
    $b.Adjustments.Item(1) = 0.12
    $b.Fill.Solid()
    $b.Fill.ForeColor.RGB = $CLR_SOFT
    $b.Line.ForeColor.RGB = $CLR_LINE; $b.Line.Visible = -1; $b.Line.Weight = 1.5
    $b.Shadow.Visible = 0
    Add-Text ($boxX + 26) ($by + 22) ($boxW - 52) 40 $a[0] 26 $true $CLR_PRIMARY $FONTH 1 0 | Out-Null
    Add-Text ($boxX + 26) ($by + 70) ($boxW - 52) 56 $a[1] 21 $false $CLR_MUTED $FONT 1 0 | Out-Null
    $by += 140 + 32
}
$y = $archY + $archH

# =============================================================
# COT PHAI
# =============================================================
$y = $topY

# --- Dai so lieu ---
$statsH = 210
Add-Box $rightX $y $colW $statsH $CLR_PRIMARY 0.05 | Out-Null
$statW = $colW / 4
$stats = @(@('40', 'use case'), @('3', 'vai trò'), @('43', 'bảng dữ liệu'), @('20', 'mô-đun'))
for ($i = 0; $i -lt 4; $i++) {
    $sx = $rightX + $i * $statW
    Add-Text $sx ($y + 30) $statW 110 $stats[$i][0] 68 $true $CLR_ACCENT $FONTH 2 0 | Out-Null
    Add-Text $sx ($y + 136) $statW 50 $stats[$i][1] 24 $false (RGBv 210 224 240) $FONT 2 0 | Out-Null
}
$y += $statsH + 46

$kq = @"
Nền tảng phục vụ đủ ba giao diện: khách hàng tra cứu và đặt dịch vụ, đối tác quản lý lịch bán và tiếp nhận khách, quản trị viên kiểm duyệt và đối soát.

Lịch phòng theo từng đêm tính đúng: đơn trả phòng ngày 21/12 chỉ chiếm phòng trong đêm 20/12, số phòng còn lại tăng từ 1 lên 5 khi sang ngày trả.

Giá vé và mức giảm giá cho kết quả đúng với dữ liệu đã chọn ở các ca đã chạy.
"@
$y = (Add-Section $rightX $y $colW 'KẾT QUẢ CHÍNH' $kq 320 $false) + 46

# --- Thu vien anh giao dien ---
$imgW = 480
$imgH = 270
$capH = 30
$rowGap = 12
$gridGap = 21
$rows = 3
$galH = 78 + 18 + ($rows * ($imgH + $capH + $rowGap)) - $rowGap + 22

Add-Box $rightX $y $colW $galH $CLR_CARD 0.04 | Out-Null
$tab = $slide.Shapes.AddShape(5, $rightX, $y, $colW, 78)
$tab.Adjustments.Item(1) = 0.16
$tab.Fill.Solid(); $tab.Fill.ForeColor.RGB = $CLR_PRIMARY
$tab.Line.Visible = 0; $tab.Shadow.Visible = 0
Add-Text ($rightX + 34) ($y + 20) ($colW - 68) 44 'GIAO DIỆN ỨNG DỤNG' 34 $true $CLR_WHITE $FONTH 1 0 | Out-Null

$shots = @(
    @('image72.png', 'Trang chủ VinTravel'),
    @('image75.png', 'Thông tin và loại phòng khách sạn'),
    @('image84.png', 'Tổng quan cổng quản trị'),
    @('image80.png', 'Trang tổng quan của đối tác'),
    @('image82.png', 'Lịch giá và số phòng theo đêm'),
    @('image87.png', 'Xác minh mã tại cổng đối tác')
)
$gy = $y + 78 + 18
for ($r = 0; $r -lt $rows; $r++) {
    for ($c = 0; $c -lt 2; $c++) {
        $idx = $r * 2 + $c
        if ($idx -ge $shots.Count) { continue }
        $gx = $rightX + 34 + $c * ($imgW + $gridGap)
        Add-Photo (Join-Path $MEDIA $shots[$idx][0]) $gx ($gy + $r * ($imgH + $capH + $rowGap)) $imgW $imgH | Out-Null
        Add-Text $gx ($gy + $r * ($imgH + $capH + $rowGap) + $imgH + 4) $imgW $capH $shots[$idx][1] 18 $false $CLR_MUTED $FONT 1 0 | Out-Null
    }
}
$y += $galH + 46

$kl = @"
•  Tách trạng thái đơn và trạng thái thanh toán cho phép theo dõi đúng trường hợp khách đã báo chuyển khoản nhưng quản trị viên chưa đối chiếu.
•  Lịch giá và số phòng theo từng đêm cho kết quả đúng ở các ca đã kiểm thử.
•  Hạn chế: quy tắc thời gian chưa dùng chung giữa tạo đơn, tạo giao dịch và xác nhận tiền; hệ thống chỉ lưu ngày sử dụng nên chưa phân biệt trước và sau giờ xuất phát.
•  Khuyến nghị: bổ sung giờ ngừng nhận khách của từng chuyến, thống nhất một hàm kiểm tra thời gian và chạy lại bộ kiểm thử trên môi trường tích hợp có MySQL thật.
"@
$y = (Add-Section $rightX $y $colW 'KẾT LUẬN VÀ KHUYẾN NGHỊ' $kl 340 $true) + 46

$tltk = @"
[1] Cục Du lịch Quốc gia Việt Nam – Chuyển đổi số trong du lịch, 2026.
[2] payOS – Tài liệu tích hợp thanh toán, 2026.
[3] Google – Gemini API, Structured outputs, 2026.
[4] Oracle – MySQL 8.0 Reference Manual, 2026.
[5] OMG – Unified Modeling Language 2.5.1, 2017.
"@
$y = (Add-Section $rightX $y $colW 'TÀI LIỆU THAM KHẢO' $tltk 180 $false)

# Duong ke chan trang
Add-Flat $margin ($H - 56) ($W - 2 * $margin) 4 $CLR_LINE | Out-Null

$out = Join-Path $DOCS 'poster_vintravel.pptx'
$pres.SaveAs($out)
$pres.Close()
$ppt.Quit()
[System.Runtime.InteropServices.Marshal]::ReleaseComObject($ppt) | Out-Null
Write-Output "DA_LUU: $out"


