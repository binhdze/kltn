# Sap xep poster thanh 2 cot doc ro rang:
# COT Trai  : muc 1, muc 3 (kien truc + UC nam canh nhau), muc 5
# COT Phai  : muc 2, muc 4, muc 6
$ErrorActionPreference='Stop'
function C([int]$r,[int]$g,[int]$b){ return $r+$g*256+$b*65536 }
$NAVY=C 18 45 86; $ACC=C 230 160 60; $INK=C 31 39 52; $MUTED=C 105 116 132; $LINE=C 214 222 232; $WHITE=C 255 255 255; $PALE=C 245 247 250
$src='C:\Users\Binh\Desktop\KLTN\VinTravel\docs\VinTravel - Poster.pptx'
$ppt=New-Object -ComObject PowerPoint.Application
$pres=$ppt.Presentations.Open($src,$false,$false,$false)
$s=$pres.Slides.Item(1)
function F($n){ foreach($sh in $s.Shapes){ if($sh.Name -eq $n){ return $sh } }; return $null }
function Hide($n){ $sh=F $n; if($sh){ $sh.Visible=0 } }
function Mv($n,$x,$y,$w,$h){ $sh=F $n; if($sh){ $sh.Left=[single]$x; $sh.Top=[single]$y; if($w){$sh.Width=[single]$w}; if($h){$sh.Height=[single]$h} } }
function Tx($n,$t,$sz,$bold,$col){ $sh=F $n; if($sh -and $sh.HasTextFrame -eq -1){ $tf=$sh.TextFrame; $tf.WordWrap=-1; $tf.AutoSize=0; $tf.MarginLeft=3;$tf.MarginRight=3;$tf.MarginTop=1;$tf.MarginBottom=1; $tr=$tf.TextRange; $tr.Text=$t; $tr.Font.Name='Segoe UI';$tr.Font.NameFarEast='Segoe UI'; if($sz){$tr.Font.Size=$sz}; if($null -ne $bold){$tr.Font.Bold=$(if($bold){-1}else{0})}; if($null -ne $col){$tr.Font.Color.RGB=[int]$col}; $sh.Width=[single]$sh.Width;$sh.Height=[single]$sh.Height } }
function HideMany($pattern){ foreach($sh in @($s.Shapes)){ if($sh.Name -like $pattern){ $sh.Visible=0 } } }
function DelMany($pattern){ foreach($sh in @($s.Shapes)){ if($sh.Name -like $pattern){ try{$sh.Delete()}catch{} } } }
function Box($n,$x,$y,$w,$h,$fill,$outline){ $b=$s.Shapes.AddShape(1,[single]$x,[single]$y,[single]$w,[single]$h); $b.Name=$n; if($null -ne $fill){$b.Fill.Solid();$b.Fill.ForeColor.RGB=[int]$fill}else{$b.Fill.Visible=0}; if($null -ne $outline){$b.Line.Visible=-1;$b.Line.ForeColor.RGB=[int]$outline;$b.Line.Weight=0.8}else{$b.Line.Visible=0}; $b.Shadow.Visible=0; [void]$b; return $b }
function Label($n,$x,$y,$w,$h,$t,$sz,$bold,$col,$align){ $tb=$s.Shapes.AddTextbox(1,[single]$x,[single]$y,[single]$w,[single]$h); $tb.Name=$n; $tf=$tb.TextFrame; $tf.WordWrap=-1;$tf.AutoSize=0; $tf.MarginLeft=2;$tf.MarginRight=2;$tf.MarginTop=0;$tf.MarginBottom=0; $tr=$tf.TextRange; $tr.Text=$t; $tr.Font.Name='Segoe UI';$tr.Font.NameFarEast='Segoe UI'; $tr.Font.Size=$sz; $tr.Font.Bold=$(if($bold){-1}else{0}); $tr.Font.Color.RGB=[int]$col; $tr.ParagraphFormat.Alignment=$align; $tb.Width=[single]$w;$tb.Height=[single]$h; [void]$tb; return $tb }
function SectionTitle($n,$idx,$title,$x,$y,$w){ [void](Label ($n+'_idx') $x $y 64 44 $idx 30 $true $ACC 2); [void](Label ($n+'_ttl') ($x+72) ($y+4) ($w-72) 40 $title 28 $true $NAVY 1) }

# Xoa cac doi tuong them truoc do
DelMany '_L2_*'; DelMany '_NEW_*'; DelMany '_T2_*'; DelMany '_TECH_*'; DelMany '_RESULT_*'; DelMany '_REF5*'; DelMany '_REF6*'
HideMany 'TextBox *'; HideMany 'Technology label *'; HideMany 'Logo *'
# An het cac text cu cua cac muc (giu anh va background)
foreach($n in @('Summary heading','Theory heading','Challenge','Project aim','Vietnamese summary','Từ khóa','Ngôn ngữ tự nhiên','Thực tế tăng cường','Motivation','Objectives heading','Administrator objective','Theory 0','Theory 1','Theory 2','Theory 3','UML analysis','UML figure heading','Natural language','Augmented reality','Use-case model heading','Use case scope','Communication between layers','Panel heading 3','Section index 3','Result summary','Web action 0','Web action 1','Admin caption','Mobile caption','Traveler request','Conversation result','Room rate','AR result label','AR reading','Conclusion','Two limitations','Recommendations','Limitations heading','Next steps heading')){ Hide $n }
# An cac header muc 1,2,4,5,6 cu de ve lai trong o moi
foreach($n in @('Section index 1','Panel heading 1','Section index 2','Panel heading 2','Section index 4','Panel heading 4','Section index 5','Panel heading 5','Section index 6','Panel heading 6')){ Hide $n }
# An background ketqua cu neu vuot
Hide 'Results background'; Hide 'Screens divider'; Hide 'Architecture separation'; Hide 'Introduction divider'; Hide 'Authorship divider'

# ===================== HEADER GIU NGUYEN =====================
# (khong doi)

# ===================== KHUNG 2 COT =====================
$LX=93; $LW=1120; $RX=1240; $RW=1050; $GAP=27
# Cot trai
Box '_L2_COL1_BG' $LX 917 $LW 1820 $PALE $LINE
Box '_L2_C1_1' ($LX+14) 931 ($LW-28) 250 $WHITE $LINE
Box '_L2_C1_3' ($LX+14) 1195 ($LW-28) 880 $WHITE $LINE
Box '_L2_C1_5' ($LX+14) 2090 ($LW-28) 625 $WHITE $LINE
# Cot phai
Box '_L2_COL2_BG' $RX 917 $RW 1820 $PALE $LINE
Box '_L2_C2_2' ($RX+14) 931 ($RW-28) 250 $WHITE $LINE
Box '_L2_C2_4' ($RX+14) 1195 ($RW-28) 880 $WHITE $LINE
Box '_L2_C2_6' ($RX+14) 2090 ($RW-28) 625 $WHITE $LINE

# ===================== COT 1 - MUC 1 =====================
SectionTitle '_L2_S1' '01' 'Mục tiêu nghiên cứu' ($LX+30) 948 ($LW-60)
Label '_L2_S1_TXT' ($LX+30) 1000 ($LW-60) 165 @"
•  Xây quy trình đặt phòng, tour, vé dùng chung dữ liệu cho khách, đối tác, quản trị viên.
•  Mô hình hóa 40 use case, lớp nghiệp vụ và 43 bảng dữ liệu VinTravel.
•  Tích hợp trợ lý tiếng Việt gợi ý dịch vụ theo ngân sách và ngày đi.
•  Kiểm thử quy tắc giá theo đêm, lịch phòng, trạng thái đơn.
"@ 20 $false $INK 1

# ===================== COT 1 - MUC 3 =====================
SectionTitle '_L2_S3' '03' 'Kiến trúc & Use Case' ($LX+30) 1212 ($LW-60)
# Mo ta ngan
Label '_L2_S3_DESC' ($LX+30) 1262 ($LW-60) 64 'Web (React) và di động (Expo) gọi chung REST API Spring Boot; MySQL kiểm tra giá và lịch phòng trước khi tạo đơn, Gemini chỉ nhận danh mục đã lọc.' 18 $false $INK 1
# 4 nhom logo, moi nhom 1 o rieng
$groups=@(
  @('FRONT-END',93,@('Logo React','Logo Vite','Logo Tailwind CSS','Logo Redux','Logo Expo')),
  @('BACK-END',420,@('Logo Java 21','Logo Spring Boot','Logo Hibernate')),
  @('DỮ LIỆU',700,@('Logo MySQL')),
  @('KHÁC',930,@('Logo Gemini'))
)
foreach($g in $groups){
  $x=$g[1]; $w=if($g[2].Count -ge 5){260}elseif($g[2].Count -ge 3){185}else{110}
  $sh=F '_L2_TECH_'+($g[0] -replace '\W','')
  Box ('_L2_TECHBOX_'+($g[0] -replace '\W','')) $x 1340 $w 150 $WHITE $LINE
  Label ('_L2_TECHHDR_'+($g[0] -replace '\W','')) ($x+4) 1346 ($w-8) 26 $g[0] 15 $true $NAVY 1
  $cx=$x+12
  foreach($nm in $g[2]){ $shp=F $nm; if($shp){$shp.Visible=-1; $shp.Left=[single]$cx;$shp.Top=[single]1378;$shp.Width=[single]48;$shp.Height=[single]48}; $cx+=50 }
}
# Anh kien truc va UC nam canh nhau, cung chieu cao, khong chen
$shp=F 'Hình 3.66. Kiến trúc hệ thống VinTravel'; if($shp){$shp.Visible=-1;$shp.Left=[single]115;$shp.Top=[single]1510;$shp.Width=[single]680;$shp.Height=[single]440}
$shp=F 'Hình 3.1. Mô hình Use Case tổng quát VinTravel'; if($shp){$shp.Visible=-1;$shp.Left=[single]812;$shp.Top=[single]1510;$shp.Width=[single]337;$shp.Height=[single]440}
Label '_L2_S3_ARCH_CAP' 115 1952 680 34 'Hình 3.66. Kiến trúc hệ thống VinTravel' 15 $false $MUTED 1
Label '_L2_S3_UC_CAP' 812 1952 337 34 'Hình 3.1. Use Case tổng quát (4 tác nhân · 40 UC)' 14 $false $MUTED 1

# ===================== COT 1 - MUC 5 =====================
SectionTitle '_L2_S5' '05' 'Kết luận & hướng phát triển' ($LX+30) 2108 ($LW-60)
Label '_L2_S5_TXT' ($LX+30) 2160 ($LW-60) 120 'Khách đặt chỗ trên web và di động; đối tác quản lý giá, phòng, check-in QR; quản trị viên duyệt, đối soát và báo cáo.' 21 $false $INK 1
Label '_L2_S5_H1' ($LX+30) 2290 ($LW-60) 30 'HẠN CHẾ' 18 $true $NAVY 1
Label '_L2_S5_T1' ($LX+30) 2322 ($LW-60) 95 '•  Lịch tour thiếu giờ khởi hành.  •  Chưa đo độ lệch AR tại điểm đến.  •  Chưa thử tải đồng thời nhiều khách.' 19 $false $INK 1
Label '_L2_S5_H2' ($LX+30) 2424 ($LW-60) 30 'HƯỚNG PHÁT TRIỂN' 18 $true $NAVY 1
Label '_L2_S5_T2' ($LX+30) 2456 ($LW-60) 115 '•  Bổ sung giờ đi và hạn nhận khách.  •  Dùng chung hàm kiểm tra thời gian.  •  Chạy lại kiểm thử trên MySQL thật.' 19 $false $INK 1

# ===================== COT 2 - MUC 2 =====================
SectionTitle '_L2_S2' '02' 'Cơ sở lý thuyết' ($RX+30) 948 ($RW-60)
Label '_L2_S2_TXT' ($RX+30) 1000 ($RW-60) 165 @"
•  CSDL quan hệ [3]: MySQL liên kết bảng bằng khóa, lưu giá theo đêm.
•  RBAC: máy chủ kiểm tra vai trò và quyền sở hữu đơn.
•  NLP [4]: Gemini tách điểm đến, ngày ở, ngân sách từ câu tiếng Việt.
•  AR: mũi tên camera xoay theo hướng điện thoại dẫn đến điểm đến.
"@ 20 $false $INK 1

# ===================== COT 2 - MUC 4 =====================
SectionTitle '_L2_S4' '04' 'Kết quả chính' ($RX+30) 1212 ($RW-60)
Label '_L2_S4_DESC' ($RX+30) 1262 ($RW-60) 55 'Trợ lý gợi ý phòng Nha Trang 1.650.000 đ/đêm cho yêu cầu “dưới 3 triệu”; máy chủ tính lại giá, số phòng khi gửi đơn.' 18 $false $INK 1
# 4 o anh: 2 web (trai), 1 admin (giua), 1 mobile (phai)
$imgs=@(
  @('Trang chủ VinTravel',1255,1325,305,180,'Web: tìm dịch vụ theo ngày'),
  @('Lịch phòng của đối tác',1570,1325,305,180,'Web: đối tác cập nhật giá'),
  @('Admin dashboard',1255,1520,620,200,'Web: quản trị theo dõi đơn'),
  @('Trợ lý gợi ý khách sạn',1895,1520,165,200,'Mobile: trợ lý'),
  @('Trang chi tiết khách sạn',2065,1520,165,200,'Mobile: chi tiết'),
  @('Chỉ hướng AR đến Vinpearl Beachfront Nha Trang',2235,1520,45,200,'AR')
)
# Su dung 3 mobile co san: xep thanh hang ngang nho hon
$mobs=@(
  @('Trợ lý gợi ý khách sạn',1420,1540,120,240),
  @('Trang chi tiết khách sạn',1560,1540,120,240),
  @('Chỉ hướng AR đến Vinpearl Beachfront Nha Trang',1700,1540,120,240)
)
# Web images
$webs=@(
  @('Trang chủ VinTravel',1255,1325,290,170),
  @('Lịch phòng của đối tác',1555,1325,290,170),
  @('Admin dashboard',1855,1325,290,170)
)
foreach($w in $webs){ $shp=F $w[0]; if($shp){$shp.Visible=-1;$shp.Left=[single]$w[1];$shp.Top=[single]$w[2];$shp.Width=[single]$w[3];$shp.Height=[single]$w[4]} }
# hidden mounts/surrounds
Hide 'Web capture surround 0'; Hide 'Web capture surround 1'; Hide 'Screen mount 0'; Hide 'Screen mount 1'; Hide 'Screen mount 2'
foreach($m in $mobs){ $shp=F $m[0]; if($shp){$shp.Visible=-1;$shp.Left=[single]$m[1];$shp.Top=[single]$m[2];$shp.Width=[single]$m[3];$shp.Height=[single]$m[4]} }
Label '_L2_S4_CAP1' 1255 1498 290 28 'Web: tìm dịch vụ' 15 $false $INK 1
Label '_L2_S4_CAP2' 1555 1498 290 28 'Web: lịch giá' 15 $false $INK 1
Label '_L2_S4_CAP3' 1855 1498 290 28 'Web: quản trị đơn' 15 $false $INK 1
Label '_L2_S4_CAP4' 1420 1784 400 28 'Mobile: trợ lý · chi tiết · AR' 15 $false $INK 1
# Ket qua kiem thu trong o rieng
Box '_L2_S4_TESTBOX' ($RX+30) 1820 ($RW-60) 230 $PALE $LINE
Label '_L2_S4_TESTH' ($RX+46) 1828 ($RW-92) 32 'KẾT QUẢ KIỂM THỬ' 20 $true $NAVY 1
Label '_L2_S4_TESTNUM' ($RX+46) 1864 220 90 '29/35' 50 $true $ACC 1
Label '_L2_S4_TESTTXT' ($RX+280) 1870 ($RW-320) 100 '35 ca · 29 đạt (82,9%). 6 ca chưa đạt: 3 ca tạo giao dịch sau ngày đi; 3 ca duyệt đơn sau tour khởi hành. Cần thống nhất quy tắc thời gian.' 17 $false $INK 1

# ===================== COT 2 - MUC 6 =====================
SectionTitle '_L2_S6' '06' 'Tài liệu tham khảo' ($RX+30) 2108 ($RW-60)
Label '_L2_S6_TXT' ($RX+30) 2160 650 380 @"
[1] OMG (2017). UML, phiên bản 2.5.1.
[2] Spring. Spring Boot 3.5 Reference.
[3] Oracle. MySQL 8.0 Reference Manual.
[4] Google. Gemini API, Structured outputs, 2026.
[5] payOS. Tài liệu thanh toán, 2026.
[6] Cục Du lịch Quốc gia Việt Nam, 2026.
"@ 20 $false $INK 1
# QR trong o rieng
$shp=F 'Mã QR xem video demo VinTravel'; if($shp){$shp.Visible=-1;$shp.Left=[single]1960;$shp.Top=[single]2200;$shp.Width=[single]250;$shp.Height=[single]250}
$shp=F 'Watch demo'; if($shp){$shp.Visible=0}
Label '_L2_S6_QR' 1940 2460 290 34 'QR video demo VinTravel' 18 $true $NAVY 1

# Đưa toàn bộ ảnh/logo lên lớp trên cùng để không bị các ô nền che
$media=@('Logo React','Logo Vite','Logo Tailwind CSS','Logo Redux','Logo Expo','Logo Java 21','Logo Spring Boot','Logo Hibernate','Logo MySQL','Logo Gemini','Hình 3.66. Kiến trúc hệ thống VinTravel','Hình 3.1. Mô hình Use Case tổng quát VinTravel','Trang chủ VinTravel','Lịch phòng của đối tác','Admin dashboard','Trợ lý gợi ý khách sạn','Trang chi tiết khách sạn','Chỉ hướng AR đến Vinpearl Beachfront Nha Trang','Mã QR xem video demo VinTravel')
foreach($mn in $media){ $m=F $mn; if($m){ $m.Visible=-1; $m.ZOrder(0) } }

# Kiem tra tran va chong trong cac o moi
$ov=0
foreach($sh in $s.Shapes){ if($sh.HasTextFrame -eq -1 -and $sh.TextFrame.HasText -eq -1 -and $sh.Visible -ne 0 -and $sh.Name -like '_L2_*'){ $bh=0;try{$bh=$sh.TextFrame.TextRange.BoundHeight}catch{}; if($bh -gt $sh.Height+6){$ov++; "TRAN $($sh.Name) h=$([math]::Round($sh.Height)) bound=$([math]::Round($bh))"} } }
"Tran text moi: $ov"
$pres.Save()
$s.Export('C:\Users\Binh\Desktop\KLTN\VinTravel\docs\VinTravel_Poster_preview.png','PNG',900,1272)
$pres.Close();$ppt.Quit()
Write-Output 'DA_XEP_2_COT'
