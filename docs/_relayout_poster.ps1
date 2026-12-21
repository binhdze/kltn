# Sap xep lai bố cục de khong con chen / de len nhau
$ErrorActionPreference='Stop'
function C([int]$r,[int]$g,[int]$b){ return $r+$g*256+$b*65536 }
$INK=C 31 39 52; $MUTED=C 105 116 132; $NAVY=C 18 45 86; $WHITE=C 255 255 255; $LINE=C 214 222 232
$src='C:\Users\Binh\Desktop\KLTN\VinTravel\docs\VinTravel - Poster.pptx'
$ppt=New-Object -ComObject PowerPoint.Application
$pres=$ppt.Presentations.Open($src,$false,$false,$false)
$s=$pres.Slides.Item(1)
function F($name){ foreach($sh in $s.Shapes){ if($sh.Name -eq $name){return $sh} }; return $null }
function M($name,$x,$y,$w,$h){ $sh=F $name; if($sh){ $sh.Left=[single]$x; $sh.Top=[single]$y; if($w){$sh.Width=[single]$w}; if($h){$sh.Height=[single]$h} } }
function T($name,$txt,$size){ $sh=F $name; if($sh -and $sh.HasTextFrame -eq -1){ $tf=$sh.TextFrame; $tf.WordWrap=-1; $tf.AutoSize=0; $tr=$tf.TextRange; $tr.Text=$txt; $tr.Font.Size=$size; $tr.Font.Name='Segoe UI'; $tr.Font.NameFarEast='Segoe UI'; $sh.Width=[single]$sh.Width; $sh.Height=[single]$sh.Height } }
function Hide($name){ $sh=F $name; if($sh){$sh.Visible=0} }
function Add-Label($x,$y,$w,$h,$text,$size,$bold,$color,$align){ $tb=$s.Shapes.AddTextbox(1,$x,$y,$w,$h); $tf=$tb.TextFrame; $tf.WordWrap=-1; $tf.AutoSize=0; $tf.MarginLeft=2;$tf.MarginRight=2;$tf.MarginTop=0;$tf.MarginBottom=0; $tr=$tf.TextRange; $tr.Text=$text; $tr.Font.Name='Segoe UI';$tr.Font.NameFarEast='Segoe UI';$tr.Font.Size=$size;$tr.Font.Bold=$(if($bold){-1}else{0});$tr.Font.Color.RGB=[int]$color; $tr.ParagraphFormat.Alignment=$align; $tb.Width=[single]$w;$tb.Height=[single]$h; return $tb }

# ---------- 1) MUC 01+02: tach thanh 2 cot, bo cac old text ----------
# An cac cu dan deu xep trung
foreach($n in @('Motivation','Objectives heading','Administrator objective','UML figure heading')){ Hide $n }
# An cac textbox tu them o lan truoc
foreach($sh in @($s.Shapes)){ if($sh.Name -like 'TextBox *'){ $t=''; if($sh.HasTextFrame -eq -1 -and $sh.TextFrame.HasText -eq -1){$t=$sh.TextFrame.TextRange.Text.Trim()}; if($t -match '^(Dữ liệu quan hệ|MySQL liên kết|Phân quyền theo|Máy chủ kiểm tra|Xử lý ngôn ngữ|Gemini tách|Thực tế tăng cường \(AR\)|Mũi tên trên camera)'){ $sh.Visible=0 } } }

# Cot trai: MUC TIEU (rich 4 y, font nho hon)
$l=Add-Label 93 992 1120 34 'MỤC TIÊU NGHIÊN CỨU' 24 $true $NAVY 1
$l.Name='_NEW_OBJ_HDR'
$obj=Add-Label 93 1032 1120 155 @"
•  Xây quy trình đặt phòng, tour và vé dùng chung dữ liệu cho ba vai trò.
•  Mô hình hóa use case, lớp nghiệp vụ và 43 bảng dữ liệu.
•  Tích hợp trợ lý tiếng Việt gợi ý theo ngân sách và ngày đi.
•  Kiểm thử quy tắc tính giá, lịch phòng và trạng thái đơn.
"@ 18 $false $INK 1
$obj.Name='_NEW_OBJ'
# Cot phai: CO SO LY THUYET 4 y
$r=Add-Label 1250 992 1040 34 'CƠ SỞ LÝ THUYẾT' 24 $true $NAVY 1
$r.Name='_NEW_THEORY_HDR'
$th=Add-Label 1250 1032 1040 176 @"
•  Dữ liệu quan hệ [3]: MySQL liên kết bảng bằng khóa để tra giá và phòng theo đêm.
•  Phân quyền: máy chủ kiểm tra vai trò và quyền sở hữu đơn.
•  Xử lý ngôn ngữ [4]: Gemini tách điểm đến, ngày ở, ngân sách.
•  Thực tế tăng cường: mũi tên camera xoay theo hướng điện thoại.
"@ 18 $false $INK 1
$th.Name='_NEW_THEORY'

# ---------- 2) MUC 03: logo 4 nhom, kien truc xuong duoi, uc nho ----------
# Dua tat ca logo len 1 hang, cach deu, khong chen anh kien truc
foreach($p in @(@('Logo React',93),@('Logo Vite',265),@('Logo Tailwind CSS',437),@('Logo Redux',609),@('Logo Expo',781),@('Logo Java 21',953),@('Logo Spring Boot',1125),@('Logo Hibernate',1297),@('Logo MySQL',1469),@('Logo Gemini',1641))){ M $p[0] $p[1] 1450 58 58 }
# An nhan tech cu de thay bang nhan moi gon
foreach($sh in @($s.Shapes)){ if($sh.Name -like '_TECH_*'){ try{$sh.Delete()}catch{} } }
$hdrs=@(@(93,'FRONT-END'),@(265,'BACK-END'),@(437,'DỮ LIỆU'),@(609,'DỊCH VỤ KHÁC'))
foreach($h in $hdrs){ $x=Add-Label $h[0] 1408 160 30 $h[1] 16 $true $NAVY 1; $x.Name='_T2_HDR_'+($h[1] -replace '\W','') }
$ds=@(@(93,'React · Vite · Tailwind · Redux · Expo'),@(265,'Java · Spring · Hibernate'),@(437,'MySQL · Flyway'),@(609,'Gemini · SMTP · Cloudinary'))
foreach($d in $ds){ $x=Add-Label $d[0] 1514 220 26 $d[1] 14 $false $MUTED 1; $x.Name='_T2_DESC_'+($d[1] -replace '\W','').Substring(0,[math]::Min(16,($d[1] -replace '\W','').Length)) }
# Anh kien truc: dat ngay duoi hang icon
M 'Hình 3.66. Kiến trúc hệ thống VinTravel' 93 1552 1540 460
# Anh use case: nho hon, dat ben phai kien truc
M 'Hình 3.1. Mô hình Use Case tổng quát VinTravel' 1690 1552 600 460
M 'Panel heading 3' 188 1272 1405 60
M 'Use-case model heading' 1690 1286 600 40
M 'Use case scope' 1690 1328 600 38
T 'Use-case model heading' 'Use Case tổng quát' 22
T 'Use case scope' '4 tác nhân · 40 ca sử dụng' 16
M 'Communication between layers' 93 1350 2190 52
T 'Communication between layers' 'Web và di động dùng chung API Spring Boot; MySQL kiểm tra giá, lịch phòng trước khi tạo đơn. Gemini không nối trực tiếp vào CSDL.' 17

# ---------- 3) MUC 04: dua result summary len tren anh, bo nhan trung ----------
# An cac result summary cu va tao moi o vi tri hop ly
Hide 'Result summary'
$rs=Add-Label 93 2330 2190 40 'Trợ lý gợi ý phòng Nha Trang 1.650.000 đ/đêm cho yêu cầu “dưới 3 triệu”; máy chủ tính lại giá và số phòng khi gửi đơn.' 18 $false $INK 1
$rs.Name='_NEW_RESULT_SUMMARY'
# An nhan mobile thu 2 bi de
foreach($sh in @($s.Shapes)){ if($sh.Name -like '_RESULT_*'){ try{$sh.Delete()}catch{} } }
# Bon nhan anh chinh: nho lai, de tren khung anh
foreach($p in @(@('Web action 0',92,2670,515),@('Web action 1',630,2670,515),@('Admin caption',1186,2670,476),@('Mobile caption',1727,2670,600))){ $sh=F $p[0]; if($sh){ $sh.Left=[single]$p[1];$sh.Top=[single]$p[2];$sh.Width=[single]$p[3];$sh.Height=[single]32; if($sh.HasTextFrame -eq -1){ $tr=$sh.TextFrame.TextRange; $tr.Font.Size=15; $sh.TextFrame.WordWrap=-1; $sh.TextFrame.AutoSize=0; $sh.Width=[single]$p[3];$sh.Height=[single]32 } } }
# Ket qua kiem thu: gon trong 1 hang, khong vuot sang Close
M 'Traveler request' 93 2800 480 34
T 'Traveler request' 'KIỂM THỬ' 22
M 'Conversation result' 93 2838 500 42
T 'Conversation result' '35 ca · 29 đạt (82,9%)' 17
M 'Room rate' 600 2800 340 74
T 'Room rate' '29/35' 44
M 'AR result label' 960 2800 1300 34
T 'AR result label' '6 ca chưa đạt' 20
M 'AR reading' 960 2838 1300 78
T 'AR reading' '3 ca tạo giao dịch sau ngày đi, 3 ca duyệt đơn sau khi tour khởi hành. Cần thống nhất quy tắc thời gian.' 16

# ---------- 4) MUC 05+06: lui len, bo cac doi ref bi de ----------
foreach($sh in @($s.Shapes)){ if($sh.Name -like '_REF5*' -or $sh.Name -like '_REF6*'){ try{$sh.Delete()}catch{} } }
M 'Panel heading 5' 191 2940 1240 60
M 'Section index 5' 93 2940 86 60
M 'Conclusion' 93 3008 1286 84
T 'Conclusion' 'Khách đặt chỗ trên web và di động; trợ lý điền trước mẫu. Đối tác quản lý giá, phòng và check-in QR. Quản trị viên duyệt, đối soát và báo cáo.' 17
M 'Limitations heading' 93 3096 161 40
M 'Two limitations' 261 3096 1129 78
T 'Two limitations' '•  Lịch tour thiếu giờ khởi hành.  •  Chưa đo độ lệch AR tại điểm đến.' 16
M 'Next steps heading' 93 3180 161 40
M 'Recommendations' 262 3180 1128 78
T 'Recommendations' '•  Bổ sung giờ đi và hạn nhận khách.  •  Dùng chung hàm kiểm tra thời gian.  •  Chạy lại kiểm thử trên MySQL thật.' 16
M 'Panel heading 6' 1516 2940 504 60
M 'Section index 6' 1418 2940 86 60
M 'Reference 1' 1473 3010 555 44
M 'Reference 2' 1473 3060 555 44
M 'Reference 3' 1473 3110 555 44
M 'Reference 4' 1473 3160 555 44
T 'Reference 4' 'Google. Gemini API, 2026.' 16
M 'Watch demo' 2030 2942 286 50
M 'Mã QR xem video demo VinTravel' 2055 3000 236 200

# Kiem tra tran
$ov=0
foreach($sh in $s.Shapes){ if($sh.HasTextFrame -eq -1 -and $sh.TextFrame.HasText -eq -1 -and $sh.Visible -ne 0){ $bh=0;try{$bh=$sh.TextFrame.TextRange.BoundHeight}catch{}; if($bh -gt $sh.Height+6){$ov++; "TRAN $($sh.Name) h=$([math]::Round($sh.Height)) bound=$([math]::Round($bh))"} } }
"Tran text: $ov ; Shapes: $($s.Shapes.Count)"
$pres.Save()
$pres.Close(); $ppt.Quit()
Write-Output 'DA_XEP_LAI'
