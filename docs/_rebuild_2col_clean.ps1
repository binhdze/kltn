$ErrorActionPreference='Stop'
# Tao poster 2 cot doc tu cac anh co san: trai 1-3-5, phai 2-4-6
# Cac o nen duoc tao TRUOC, anh/dat len SAU de khong bi che.
function C([int]$r,[int]$g,[int]$b){ return $r+$g*256+$b*65536 }
$NAVY=C 18 45 86; $ACC=C 230 160 60; $INK=C 31 39 52; $MUTED=C 105 116 132; $LINE=C 214 222 232; $WHITE=C 255 255 255; $PALE=C 245 247 250
$src='C:\Users\Binh\Desktop\KLTN\VinTravel\docs\VinTravel - Poster.pptx'
$ppt=New-Object -ComObject PowerPoint.Application
$pres=$ppt.Presentations.Open($src,$false,$false,$false)
$s=$pres.Slides.Item(1)
function F($n){ foreach($sh in $s.Shapes){ if($sh.Name -eq $n){ return $sh } }; return $null }
function HideAllExcept($keep){
  foreach($sh in @($s.Shapes)){
    if($keep -contains $sh.Name){continue}
    $sh.Visible=0
  }
}
function Del($n){ $sh=F $n; if($sh){ $sh.Delete() } }
function Box($n,$x,$y,$w,$h,$fill){ $b=$s.Shapes.AddShape(1,[single]$x,[single]$y,[single]$w,[single]$h); $b.Name=$n; $b.Fill.Solid(); $b.Fill.ForeColor.RGB=[int]$fill; $b.Line.Visible=-1; $b.Line.ForeColor.RGB=[int]$LINE; $b.Line.Weight=0.8; $b.Shadow.Visible=0; [void]$b; return $b }
function Label($n,$x,$y,$w,$h,$t,$sz,$bold,$col,$align){ $tb=$s.Shapes.AddTextbox(1,[single]$x,[single]$y,[single]$w,[single]$h); $tb.Name=$n; $tf=$tb.TextFrame; $tf.WordWrap=-1;$tf.AutoSize=0;$tf.MarginLeft=2;$tf.MarginRight=2;$tf.MarginTop=0;$tf.MarginBottom=0; $tr=$tf.TextRange; $tr.Text=$t; $tr.Font.Name='Segoe UI';$tr.Font.NameFarEast='Segoe UI';$tr.Font.Size=$sz;$tr.Font.Bold=$(if($bold){-1}else{0});$tr.Font.Color.RGB=[int]$col;$tr.ParagraphFormat.Alignment=$align; $tb.Width=[single]$w;$tb.Height=[single]$h; [void]$tb; return $tb }
function SectionTitle($n,$idx,$title,$x,$y,$w){ [void](Label ($n+'_idx') $x $y 60 44 $idx 30 $true $ACC 2); [void](Label ($n+'_ttl') ($x+68) ($y+4) ($w-68) 40 $title 27 $true $NAVY 1) }
function Place($n,$x,$y,$w,$h){ $sh=F $n; if($sh){ $sh.Visible=-1; $sh.Left=[single]$x;$sh.Top=[single]$y;$sh.Width=[single]$w;$sh.Height=[single]$h; [void]$sh.ZOrder(0) } }

$keep=@(
 'Masthead base','Ha Long Bay, original travel illustration','Fade between artwork and masthead',
 'Industrial University of Ho Chi Minh City','Faculty','Institution divider','Degree','Graduation thesis',
 'VinTravel wordmark','Title','Authorship divider','Student 0','Student 1','Supervisor','Supervisor label',
 'Abstract background','Summary heading','Từ khóa','Vietnamese summary','Theory heading','Challenge','Project aim',
 'Ngôn ngữ tự nhiên','Thực tế tăng cường','Introduction divider',
 'Logo React','Logo Vite','Logo Tailwind CSS','Logo Redux','Logo Expo','Logo Java 21','Logo Spring Boot','Logo Hibernate','Logo MySQL','Logo Gemini',
 'Hình 3.66. Kiến trúc hệ thống VinTravel','Hình 3.1. Mô hình Use Case tổng quát VinTravel',
 'Trang chủ VinTravel','Lịch phòng của đối tác','Admin dashboard','Trợ lý gợi ý khách sạn','Trang chi tiết khách sạn','Chỉ hướng AR đến Vinpearl Beachfront Nha Trang',
 'Mã QR xem video demo VinTravel',
 'Closing field','Panorama contrast','Ruộng bậc thang, minh họa du lịch Việt Nam'
)
# Xoa cac shape tu them truoc do
foreach($sh in @($s.Shapes)){ if($sh.Name -like '_*'){ try{$sh.Delete()}catch{} } }
HideAllExcept $keep

# ===== 1. TAO O NEN TRUOC =====
$LX=93;$LW=1120;$RX=1240;$RW=1050
[void](Box '_BG_L' $LX 917 $LW 1820 $PALE)
[void](Box '_BG_R' $RX 917 $RW 1820 $PALE)
[void](Box '_CELL_L1' ($LX+14) 931 ($LW-28) 250 $WHITE)
[void](Box '_CELL_L3' ($LX+14) 1195 ($LW-28) 880 $WHITE)
[void](Box '_CELL_L5' ($LX+14) 2090 ($LW-28) 625 $WHITE)
[void](Box '_CELL_R2' ($RX+14) 931 ($RW-28) 250 $WHITE)
[void](Box '_CELL_R4' ($RX+14) 1195 ($RW-28) 880 $WHITE)
[void](Box '_CELL_R6' ($RX+14) 2090 ($RW-28) 625 $WHITE)
[void](Box '_BOX_FE' 105 1340 260 150 $WHITE)
[void](Box '_BOX_BE' 425 1340 190 150 $WHITE)
[void](Box '_BOX_DB' 625 1340 140 150 $WHITE)
[void](Box '_BOX_OT' 775 1340 140 150 $WHITE)
[void](Box '_BOX_TEST' 1270 1820 985 230 $PALE)

# ===== 2. NOI DUNG =====
# Cot trai - muc 1
SectionTitle '_T_S1' '01' 'Mục tiêu nghiên cứu' ($LX+30) 948 ($LW-60)
[void](Label '_T_S1_BODY' ($LX+30) 1000 ($LW-60) 165 @"
•  Xây quy trình đặt phòng, tour, vé dùng chung dữ liệu cho khách, đối tác, quản trị viên.
•  Mô hình hóa 40 use case, lớp nghiệp vụ và 43 bảng dữ liệu VinTravel.
•  Tích hợp trợ lý tiếng Việt gợi ý dịch vụ theo ngân sách và ngày đi.
•  Kiểm thử quy tắc giá theo đêm, lịch phòng, trạng thái đơn.
"@ 20 $false $INK 1)

# Cot trai - muc 3
SectionTitle '_T_S3' '03' 'Kiến trúc & Use Case' ($LX+30) 1212 ($LW-60)
[void](Label '_T_S3_DESC' ($LX+30) 1262 ($LW-60) 64 'Web và di động gọi chung REST API Spring Boot; MySQL kiểm tra giá và lịch phòng trước khi tạo đơn, Gemini chỉ nhận danh mục đã lọc.' 18 $false $INK 1)
[void](Label '_T_FE_H' 109 1346 252 26 'FRONT-END' 15 $true $NAVY 1)
[void](Label '_T_BE_H' 429 1346 182 26 'BACK-END' 15 $true $NAVY 1)
[void](Label '_T_DB_H' 629 1346 132 26 'DỮ LIỆU' 15 $true $NAVY 1)
[void](Label '_T_OT_H' 779 1346 132 26 'KHÁC' 15 $true $NAVY 1)

# Cot trai - muc 5
SectionTitle '_T_S5' '05' 'Kết luận & hướng phát triển' ($LX+30) 2108 ($LW-60)
[void](Label '_T_S5_BODY' ($LX+30) 2160 ($LW-60) 120 'Khách đặt chỗ trên web và di động; đối tác quản lý giá, phòng, check-in QR; quản trị viên duyệt, đối soát và báo cáo.' 21 $false $INK 1)
[void](Label '_T_S5_H1' ($LX+30) 2290 ($LW-60) 30 'HẠN CHẾ' 18 $true $NAVY 1)
[void](Label '_T_S5_T1' ($LX+30) 2322 ($LW-60) 95 '•  Lịch tour thiếu giờ khởi hành.  •  Chưa đo độ lệch AR tại điểm đến.  •  Chưa thử tải đồng thời nhiều khách.' 19 $false $INK 1)
[void](Label '_T_S5_H2' ($LX+30) 2424 ($LW-60) 30 'HƯỚNG PHÁT TRIỂN' 18 $true $NAVY 1)
[void](Label '_T_S5_T2' ($LX+30) 2456 ($LW-60) 115 '•  Bổ sung giờ đi và hạn nhận khách.  •  Dùng chung hàm kiểm tra thời gian.  •  Chạy lại kiểm thử trên MySQL thật.' 19 $false $INK 1)

# Cot phai - muc 2
SectionTitle '_T_S2' '02' 'Cơ sở lý thuyết' ($RX+30) 948 ($RW-60)
[void](Label '_T_S2_BODY' ($RX+30) 1000 ($RW-60) 165 @"
•  CSDL quan hệ [3]: MySQL liên kết bảng bằng khóa, lưu giá theo đêm.
•  RBAC: máy chủ kiểm tra vai trò và quyền sở hữu đơn.
•  NLP [4]: Gemini tách điểm đến, ngày ở, ngân sách từ câu tiếng Việt.
•  AR: mũi tên camera xoay theo hướng điện thoại dẫn đến điểm đến.
"@ 20 $false $INK 1)

# Cot phai - muc 4
SectionTitle '_T_S4' '04' 'Kết quả chính' ($RX+30) 1212 ($RW-60)
[void](Label '_T_S4_DESC' ($RX+30) 1262 ($RW-60) 55 'Trợ lý gợi ý phòng Nha Trang 1.650.000 đ/đêm; máy chủ tính lại giá, số phòng khi gửi đơn.' 18 $false $INK 1)
[void](Label '_T_W1' 1255 1498 290 28 'Web: tìm dịch vụ' 15 $false $INK 1)
[void](Label '_T_W2' 1555 1498 290 28 'Web: lịch giá' 15 $false $INK 1)
[void](Label '_T_W3' 1855 1498 290 28 'Web: quản trị đơn' 15 $false $INK 1)
[void](Label '_T_M1' 1255 1784 410 28 'Mobile: trợ lý · chi tiết · AR' 15 $false $INK 1)
[void](Label '_T_TEST_H' 1286 1828 930 32 'KẾT QUẢ KIỂM THỬ' 20 $true $NAVY 1)
[void](Label '_T_TEST_N' 1286 1864 220 90 '29/35' 50 $true $ACC 1)
[void](Label '_T_TEST_T' 1520 1870 700 100 '35 ca · 29 đạt (82,9%). 6 ca chưa đạt: 3 ca tạo giao dịch sau ngày đi; 3 ca duyệt đơn sau tour khởi hành. Cần thống nhất quy tắc thời gian.' 17 $false $INK 1)

# Cot phai - muc 6
SectionTitle '_T_S6' '06' 'Tài liệu tham khảo' ($RX+30) 2108 ($RW-60)
[void](Label '_T_S6_BODY' ($RX+30) 2160 650 380 @"
[1] OMG (2017). UML, phiên bản 2.5.1.
[2] Spring. Spring Boot 3.5 Reference.
[3] Oracle. MySQL 8.0 Reference Manual.
[4] Google. Gemini API, Structured outputs, 2026.
[5] payOS. Tài liệu thanh toán, 2026.
[6] Cục Du lịch Quốc gia VN, 2026.
"@ 20 $false $INK 1)
[void](Label '_T_QR_CAP' 1940 2460 290 34 'QR video demo VinTravel' 18 $true $NAVY 1)

# ===== 3. DAT ANH/LOGO LEN SAU CUNG (TREN CUNG) =====
$logos=@(@('Logo React',115,1378,48),@('Logo Vite',168,1378,48),@('Logo Tailwind CSS',221,1378,48),@('Logo Redux',274,1378,48),@('Logo Expo',327,1378,48),@('Logo Java 21',445,1378,48),@('Logo Spring Boot',498,1378,48),@('Logo Hibernate',551,1378,48),@('Logo MySQL',645,1378,48),@('Logo Gemini',795,1378,48))
foreach($p in $logos){ Place $p[0] $p[1] $p[2] $p[3] $p[3] }
Place 'Hình 3.66. Kiến trúc hệ thống VinTravel' 115 1510 680 440
Place 'Hình 3.1. Mô hình Use Case tổng quát VinTravel' 812 1510 337 440
Place 'Trang chủ VinTravel' 1255 1325 290 170
Place 'Lịch phòng của đối tác' 1555 1325 290 170
Place 'Admin dashboard' 1855 1325 290 170
Place 'Trợ lý gợi ý khách sạn' 1255 1540 120 240
Place 'Trang chi tiết khách sạn' 1400 1540 120 240
Place 'Chỉ hướng AR đến Vinpearl Beachfront Nha Trang' 1545 1540 120 240
Place 'Mã QR xem video demo VinTravel' 1960 2200 250 250

$pres.Save()
$s.Export('C:\Users\Binh\Desktop\KLTN\VinTravel\docs\VinTravel_Poster_preview.png','PNG',900,1272)
$pres.Close();$ppt.Quit()
Write-Output 'DA_TAO_LAI_2_COT'
