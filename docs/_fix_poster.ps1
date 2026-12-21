# =============================================================
# Chinh sua truc tiep "VinTravel - Poster.pptx"
# - Lam day du cac muc
# - Tech logos chia FE / BE / SQL / Dich vu khac
# - Thu nho so do Use Case
# - Sap xep lai bo cuc
# - Ket qua chinh: them man hinh mobile + web va ca kiem thu
# =============================================================
$ErrorActionPreference = 'Stop'
function C([int]$r,[int]$g,[int]$b){ return $r + $g*256 + $b*65536 }

$NAVY  = C 18 45 86
$ACC   = C 230 160 60
$INK   = C 31 39 52
$MUTED = C 105 116 132
$LINE  = C 214 222 232
$WHITE = C 255 255 255
$F  = 'Segoe UI'
$FB = 'Segoe UI Semibold'

$src = 'C:\Users\Binh\Desktop\KLTN\VinTravel\docs\VinTravel - Poster.pptx'
$out = 'C:\Users\Binh\Desktop\KLTN\VinTravel\docs\VinTravel - Poster.pptx'

$ppt  = New-Object -ComObject PowerPoint.Application
$pres = $ppt.Presentations.Open($src, $false, $false, $false)
$s    = $pres.Slides.Item(1)
$H     = $pres.PageSetup.SlideHeight
$W     = $pres.PageSetup.SlideWidth

# --- Tim shape theo ten hoac text ---
function Find-Shape($name, $textStart) {
    foreach ($sh in $s.Shapes) {
        if ($name -and $sh.Name -eq $name) { return $sh }
        if ($textStart -and $sh.HasTextFrame -eq -1 -and $sh.TextFrame.HasText -eq -1) {
            $t = $sh.TextFrame.TextRange.Text.Trim()
            if ($t.StartsWith($textStart)) { return $sh }
        }
    }
    return $null
}
function Set-Text($sh, $text, $size, $bold, $color) {
    if ($null -eq $sh) { return }
    $tf = $sh.TextFrame
    $tf.WordWrap = -1
    $tf.AutoSize = 0
    $tf.MarginLeft = 3; $tf.MarginRight = 3; $tf.MarginTop = 2; $tf.MarginBottom = 2
    $tr = $tf.TextRange
    $tr.Text = $text
    $tr.Font.Name = $F; $tr.Font.NameFarEast = $F
    if ($size) { $tr.Font.Size = $size }
    if ($null -ne $bold) { $tr.Font.Bold = $(if ($bold){-1}else{0}) }
    if ($null -ne $color) { $tr.Font.Color.RGB = [int]$color }
    $tr.ParagraphFormat.SpaceWithin = 1.08
    $tr.ParagraphFormat.SpaceAfter = 2
    # dat lai kich thuoc sau khi gan chu (PowerPoint tu thu textbox)
    $sh.Width = [single]$sh.Width
    $sh.Height = [single]$sh.Height
}
function Move-Sh($sh, $x, $y, $w, $h) {
    if ($null -eq $sh) { return }
    $sh.Left = [single]$x; $sh.Top = [single]$y
    if ($w) { $sh.Width = [single]$w }
    if ($h) { $sh.Height = [single]$h }
}
function Add-Box($x,$y,$w,$h,$fill) {
    $b = $s.Shapes.AddShape(1, $x, $y, $w, $h)
    $b.Fill.Solid(); $b.Fill.ForeColor.RGB = [int]$fill
    $b.Line.Visible = -1; $b.Line.ForeColor.RGB = [int]$LINE; $b.Line.Weight = 0.8
    $b.Shadow.Visible = 0
    return $b
}
function Add-Label($x,$y,$w,$h,$text,$size,$bold,$color,$align) {
    $tb = $s.Shapes.AddTextbox(1, $x, $y, $w, $h)
    $tf = $tb.TextFrame
    $tf.WordWrap=-1; $tf.AutoSize=0
    $tf.MarginLeft=2; $tf.MarginRight=2; $tf.MarginTop=0; $tf.MarginBottom=0
    $tr=$tf.TextRange; $tr.Text=$text
    $tr.Font.Name=$F; $tr.Font.NameFarEast=$F; $tr.Font.Size=$size
    $tr.Font.Bold=$(if($bold){-1}else{0}); $tr.Font.Color.RGB=[int]$color
    $tr.ParagraphFormat.Alignment=$align
    $tr.ParagraphFormat.SpaceWithin=1.05
    $tb.Width=[single]$w; $tb.Height=[single]$h
    return $tb
}

# =============================================================
# 1) TOM TAT / TU KHOA  (bổ sung phần bị thiếu)
# =============================================================
Set-Text (Find-Shape 'Vietnamese summary') @"
Khi lên kế hoạch du lịch, khách cần đặt phòng, tour và vé cho cùng một chuyến đi. Giá và số phòng thay đổi theo từng đêm khiến việc tính tổng chi phí gặp khó khăn.
VinTravel tập hợp toàn bộ dịch vụ trên một nền tảng, hỗ trợ tra cứu bằng tiếng Việt, trợ lý AI gợi ý dịch vụ theo ngân sách và ngày đi, thanh toán trực tuyến, quản lý đơn cho đối tác và chỉ hướng thực tế tăng cường trên di động.
"@ 19 $false $INK
Set-Text (Find-Shape 'Từ khóa') 'Từ khóa: Đặt chỗ trực tuyến · Trợ lý AI · Thực tế tăng cường · Quản lý lịch bán' 17 $false $MUTED

# Bo cuc lai 3 cot tom tat de khong chen
Move-Sh (Find-Shape 'Summary heading') 93 690 420 42
Move-Sh (Find-Shape 'Theory heading')  93 758 420 36
Move-Sh (Find-Shape 'Vietnamese summary') 93 792 1450 92
Move-Sh (Find-Shape 'Từ khóa') 1580 696 710 60

Move-Sh (Find-Shape 'Challenge') 1575 758 350 36
Move-Sh (Find-Shape 'Project aim') 1950 758 340 36
Set-Text (Find-Shape 'Ngôn ngữ tự nhiên') 'Giá và phòng đổi theo từng đêm, khách khó tính tổng chi phí.' 18 $false $INK
Set-Text (Find-Shape 'Thực tế tăng cường') 'Xây nền tảng thống nhất cho khách, đối tác và quản trị viên.' 18 $false $INK
Move-Sh (Find-Shape 'Ngôn ngữ tự nhiên') 1575 792 350 80
Move-Sh (Find-Shape 'Thực tế tăng cường') 1950 792 350 80

# =============================================================
# 2) MUC 01 - MUC TIEU (lam day du, 4 y) va CO SO LY THUYET
# =============================================================
$mot = Find-Shape 'Motivation'
$obj = Find-Shape 'Objectives heading'
$adm = Find-Shape 'Administrator objective'
Set-Text $mot "•  Xây dựng quy trình đặt phòng, tour và vé dùng chung dữ liệu cho ba vai trò." 19 $false $INK
Set-Text $obj "•  Mô hình hóa use case, lớp nghiệp vụ và 43 bảng dữ liệu của VinTravel.`n•  Tích hợp trợ lý tiếng Việt gợi ý dịch vụ theo ngân sách và ngày đi.`n•  Kiểm thử quy tắc tính giá, lịch phòng và trạng thái đơn." 18 $false $INK
Set-Text $adm "•  Quản trị viên đối chiếu chuyển khoản, duyệt dịch vụ và xem báo cáo." 18 $false $INK
Move-Sh $mot  93 1000 2180 46
Move-Sh $obj  93 1050 2180 104
Move-Sh $adm  93 1160 2180 50

# Cot trai: 4 y co so ly thuyet
$theory = @(
  @('Dữ liệu quan hệ [3]', 'MySQL liên kết các bảng bằng khóa để tra giá và số phòng theo ngày.'),
  @('Phân quyền theo vai trò', 'Máy chủ kiểm tra vai trò và quyền sở hữu đơn trước khi thay đổi.'),
  @('Xử lý ngôn ngữ tự nhiên [4]', 'Gemini tách điểm đến, ngày ở và ngân sách từ câu hỏi tiếng Việt.'),
  @('Thực tế tăng cường (AR)', 'Mũi tên trên camera xoay theo hướng điện thoại dẫn khách đến điểm đến.')
)
$ty = 990
foreach ($t in $theory) {
    $hd = Add-Label 950 $ty 630 34 $t[0] 20 $true $NAVY 1
    $bd = Add-Label 950 ($ty+36) 630 52 $t[1] 17 $false $INK 1
    $ty += 100
}

# =============================================================
# 3) MUC 03 - KIEN TRUC / CONG NGHE / USE CASE
# =============================================================
# Thu nho so do use case (hinh 3) - tu 934x873 xuong con 660x617
$uc = Find-Shape 'Hình 3.1. Mô hình Use Case tổng quát VinTravel'
if ($uc) { Move-Sh $uc 1680 1410 680 636 }
$uch = Find-Shape 'Use-case model heading'
$ucs = Find-Shape 'Use case scope'
Move-Sh $uch 1410 1286 950 40
Move-Sh $ucs 1410 1328 950 38
Set-Text $uch 'Mô hình Use Case tổng quát' 25 $true $NAVY 1
Set-Text $ucs '4 tác nhân · 40 use case · 23 đặc tả' 18 $false $MUTED 1

# Huong dan text mo ta kien truc ngan gon
Set-Text (Find-Shape 'Communication between layers') @"
Web (React) và di động (Expo) gọi chung REST API của Spring Boot. Máy chủ kiểm tra giá, lịch phòng trong MySQL trước khi tạo đơn; Gemini chỉ nhận danh mục đã lọc, không nối trực tiếp vào cơ sở dữ liệu.
"@ 18 $false $INK
Move-Sh (Find-Shape 'Communication between layers') 93 1341 1280 88

# Xep lai logo cong nghe thanh 4 nhom: FE / BE / SQL / Dich vu khac
$logoMap = @{
  'Logo React'='react'; 'Logo Vite'='vite'; 'Logo Tailwind CSS'='tailwindcss'; 'Logo Redux'='redux'
  'Logo Expo'='expo'; 'Logo Java 21'='openjdk'; 'Logo Spring Boot'='springboot'; 'Logo Hibernate'='hibernate'
  'Logo MySQL'='mysql'; 'Logo Gemini'='gemini'
}
$techDir = 'C:\Users\Binh\Desktop\KLTN\VinTravel\docs\poster_logos'
$groups = @(
  @{ title='FRONT-END'; names=@('Logo React','Logo Vite','Logo Tailwind CSS','Logo Redux','Logo Expo'); x=93; color=$NAVY },
  @{ title='BACK-END'; names=@('Logo Java 21','Logo Spring Boot','Logo Hibernate'); x=420; color=$NAVY },
  @{ title='CƠ SỞ DỮ LIỆU'; names=@('Logo MySQL'); x=700; color=$NAVY },
  @{ title='DỊCH VỤ KHÁC'; names=@('Logo Gemini'); x=930; color=$NAVY }
)
# An tat ca label va logo cu
foreach($sh in $s.Shapes){
  if($sh.Name -like 'Logo *' -or $sh.Name -like 'Technology label*'){ $sh.Visible = 0 }
}
# Xoa cac nhom cu neu co
foreach($sh in @($s.Shapes)){ if($sh.Name -like '_TECH_*'){ try{$sh.Delete()}catch{} } }

# An cac nhan ly thuyet cu (da thay bang TextBox 118-125)
foreach($old in @('Theory 0','Theory 1','Theory 2','Theory 3','UML analysis','Natural language','Augmented reality')){
  $sh = Find-Shape $old
  if($sh){ $sh.Visible = 0 }
}

$lblY = 1450
$icoY = 1495
$icoS = 64
foreach($g in $groups){
  $w = if($g.names.Count -le 1){230} elseif($g.names.Count -eq 3){270} else {310}
  $hd = Add-Label $g.x $lblY $w 34 $g.title 18 $true $g.color 1
  $hd.Name = '_TECH_HDR_' + ($g.title -replace '\W','')
  $cx = $g.x + 8
  foreach($nm in $g.names){
    $sh = Find-Shape $nm
    if($sh){ $sh.Visible = -1; Move-Sh $sh $cx $icoY $icoS $icoS }
    $lab = Find-Shape $null ($nm -replace 'Logo ','')
    if($lab -and $lab.Name -notlike 'Logo*'){ $lab.Visible = 0 }
    $cx += 62
  }
}
# Them cac nhan moi, can doi duoi icon
Add-Label 93   1585 310 26 'React · Vite · Tailwind · Redux · Expo' 15 $false $MUTED 1 | ForEach-Object {$_.Name='_TECH_DESC_FE'}
Add-Label 420  1585 270 26 'Java 21 · Spring Boot · JPA' 15 $false $MUTED 1 | ForEach-Object {$_.Name='_TECH_DESC_BE'}
Add-Label 700  1585 230 26 'MySQL 8 · Flyway' 15 $false $MUTED 1 | ForEach-Object {$_.Name='_TECH_DESC_DB'}
Add-Label 930  1585 300 26 'Gemini API · SMTP · Cloudinary' 15 $false $MUTED 1 | ForEach-Object {$_.Name='_TECH_DESC_OT'}
# Duong ke ngang ket thuc nhom
$ln = Add-Box 93 1625 1150 2 $LINE
$ln.Name = '_TECH_LINE'
# Mo ta ngan duoi
Add-Label 93 1638 1150 40 'Kiến trúc phân tầng, API REST phục vụ đồng thời web và di động.' 17 $false $INK 1 | ForEach-Object {$_.Name='_TECH_NOTE'}

# =============================================================
# 4) MUC 04 - KET QUA CHINH: them mobile + web + ca kiem thu
# =============================================================
# Tieu de va tong quan ket qua
Set-Text (Find-Shape 'Panel heading 4') 'Kết quả chính' 42 $true $NAVY 0
Set-Text (Find-Shape 'Result summary') @"
Trợ lý gợi ý phòng Nha Trang giá 1.650.000 đồng/đêm cho yêu cầu “dưới 3 triệu”. Máy chủ tính lại giá và số phòng khi khách gửi đơn.
"@ 18 $false $INK
Move-Sh (Find-Shape 'Result summary') 93 2345 2100 56

# 4 anh chinh (giu nguyên anh cu, dan lai nhãn)
$captions = @(
  @('Web action 0','Khách tìm dịch vụ theo ngày (Web)'),
  @('Web action 1','Đối tác cập nhật lịch giá (Web)'),
  @('Admin caption','Quản trị viên theo dõi đơn (Web)'),
  @('Mobile caption','Gợi ý phòng & chỉ hướng AR (Mobile)')
)
foreach($c in $captions){
  $sh=Find-Shape $c[0]
  if($sh){ Set-Text $sh $c[1] 16 $false $INK; $sh.Width=[single]$sh.Width }
}
# them nhan mobile thu 2 (ve PDF / lich trinh)
$mc = Add-Label 2134 2712 150 28 'Lịch trình & phiếu PDF (Mobile)' 13 $false $INK 1
$mc.Name = '_RESULT_MOBILE2'

# Ket qua kiem thu - bo sung so lieu day du
Set-Text (Find-Shape 'Traveler request') 'Kết quả kiểm thử' 24 $true $NAVY 0
Set-Text (Find-Shape 'Conversation result') '35 ca · 29 đạt (82,9%) · 6 chưa đạt' 17 $false $INK
Set-Text (Find-Shape 'Pass rate') '29/35' 46 $true $ACC 2
Set-Text (Find-Shape 'AR result label') '6 ca chưa đạt' 20 $true (C 200 70 70) 0
Set-Text (Find-Shape 'AR reading') @"
3 ca: vẫn tạo giao dịch hoặc báo chuyển khoản sau ngày đi. 3 ca: vẫn xác nhận đơn sau khi tour khởi hành. Cần thống nhất quy tắc thời gian giữa tạo đơn, thanh toán và duyệt tiền.
"@ 16 $false $INK

Move-Sh (Find-Shape 'Traveler request')  93 2810 500 40
Move-Sh (Find-Shape 'Conversation result') 93 2855 500 48
Move-Sh (Find-Shape 'Pass rate') 615 2820 363 80
Move-Sh (Find-Shape 'AR result label') 1121 2810 1168 36
Move-Sh (Find-Shape 'AR reading') 1121 2850 1168 100

# =============================================================
# 5) MUC 05 - KET LUAN (lam ro 3 y)
# =============================================================
Set-Text (Find-Shape 'Conclusion') @"
Khách đặt chỗ trên web và di động; trợ lý điền trước mẫu đặt phòng. Đối tác quản lý giá, lịch phòng và check-in QR. Quản trị viên duyệt dịch vụ, đối soát tiền và xem báo cáo.
"@ 18 $false $INK
Set-Text (Find-Shape 'Two limitations') @"
•  Lịch tour chỉ lưu ngày đi, chưa có giờ khởi hành.
•  Chưa đo độ lệch của chỉ hướng AR tại điểm đến.
•  Chưa thử tải đồng thời nhiều khách đặt cùng phòng.
"@ 17 $false $INK
Set-Text (Find-Shape 'Recommendations') @"
•  Bổ sung giờ xuất phát và hạn nhận khách cho từng tour.
•  Dùng chung một hàm kiểm tra thời gian ở mọi bước.
•  Chạy lại kiểm thử trên MySQL thật, thử AR tại nhiều địa điểm.
"@ 17 $false $INK
Move-Sh (Find-Shape 'Conclusion') 93 3030 1286 100
Move-Sh (Find-Shape 'Two limitations') 261 3140 1129 100
Move-Sh (Find-Shape 'Recommendations') 262 3240 1128 100

# =============================================================
# 6) MUC 06 - TAI LIEU (bo sung 2 y)
# =============================================================
Set-Text (Find-Shape 'Reference 4') '[4] Google. Gemini API, Structured outputs, 2026.' 16 $false $INK
$r5 = Add-Label 1421 3270 50 36 '[5]' 16 $false $INK 1; $r5.Name='_REF5N'
$r5t= Add-Label 1473 3270 555 36 '[5] payOS. Tài liệu thanh toán, 2026.' 16 $false $INK 1; $r5t.Name='_REF5T'
$r6 = Add-Label 1421 3310 50 36 '[6]' 16 $false $INK 1; $r6.Name='_REF6N'
$r6t= Add-Label 1473 3310 555 36 '[6] Cục Du lịch Quốc gia VN, 2026.' 16 $false $INK 1; $r6t.Name='_REF6T'

# =============================================================
# Kiem tra tran va luu
# =============================================================
$overflow=0
foreach($sh in $s.Shapes){
  if($sh.HasTextFrame -eq -1 -and $sh.TextFrame.HasText -eq -1 -and $sh.Visible -ne 0){
    $bh=0; try{$bh=$sh.TextFrame.TextRange.BoundHeight}catch{}
    if($bh -gt ($sh.Height + 5)){ $overflow++; "TRAN $($sh.Name): h=$([math]::Round($sh.Height)) bound=$([math]::Round($bh))" }
  }
}
"So textbox tran: $overflow"
$pres.Save()
$pres.SaveAs($out)
$pres.Close()
$ppt.Quit()
Write-Output "DA_SUA: $out"



