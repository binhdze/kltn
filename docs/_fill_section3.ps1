$ErrorActionPreference = 'Stop'

# Bo sung phan "Danh gia & kiem chung" vao khoang trong cuoi muc 03.
$file = 'C:\Users\Binh\Desktop\KLTN\VinTravel\docs\VinTravel_Poster_VI.pptx'
$pdf = 'C:\Users\Binh\Desktop\KLTN\VinTravel\docs\VinTravel_Poster_VI_updated.pdf'
$png = 'C:\Users\Binh\Desktop\KLTN\VinTravel\docs\VinTravel_Poster_VI_updated_preview.png'

function RGBv([int]$r, [int]$g, [int]$b) { return $r + $g * 256 + $b * 65536 }
$NAVY  = RGBv 18 58 99
$TEAL  = RGBv 14 132 128
$AMBER = RGBv 232 163 61
$DARK  = RGBv 40 46 56
$MUTED = RGBv 94 105 120
$CARD  = RGBv 255 255 255
$SOFT  = RGBv 236 243 250
$PALE  = RGBv 246 249 252

$ppt = New-Object -ComObject PowerPoint.Application
$pres = $ppt.Presentations.Open($file, $false, $false, $false)
$sl = $pres.Slides.Item(1)

# Xoa cac the cu o cuoi muc 03 neu chay lai script
for ($i = $sl.Shapes.Count; $i -ge 1; $i--) {
    $s = $sl.Shapes.Item($i)
    if ($s.Name -like 'M3_*') { $s.Delete() }
}

function Add-Box([double]$x, [double]$y, [double]$w, [double]$h, [int]$fill, [double]$radius = 0.08) {
    $s = $sl.Shapes.AddShape(5, [single]$x, [single]$y, [single]$w, [single]$h)
    try { $s.Adjustments.Item(1) = [single]$radius } catch {}
    $s.Fill.Solid(); $s.Fill.ForeColor.RGB = $fill
    $s.Line.Visible = 0; $s.Shadow.Visible = 0
    return $s
}
function Add-Text([double]$x, [double]$y, [double]$w, [double]$h, [string]$text, [single]$size, [int]$bold, [int]$color, [int]$align = 1, [single]$spacing = 1.1) {
    $tb = $sl.Shapes.AddTextbox(1, [single]$x, [single]$y, [single]$w, [single]$h)
    $tf = $tb.TextFrame
    $tf.WordWrap = -1; $tf.AutoSize = 0
    $tf.MarginLeft = 0; $tf.MarginRight = 0; $tf.MarginTop = 0; $tf.MarginBottom = 0
    $tr = $tf.TextRange; $tr.Text = $text
    $tr.Font.Name = 'Montserrat'; $tr.Font.NameFarEast = 'Montserrat'
    $tr.Font.Size = $size; $tr.Font.Bold = $bold; $tr.Font.Color.RGB = $color
    $tr.ParagraphFormat.Alignment = $align
    $tr.ParagraphFormat.SpaceWithin = $spacing
    $tr.ParagraphFormat.SpaceBefore = 0; $tr.ParagraphFormat.SpaceAfter = 0
    return $tb
}

# Toa do theo script chinh
$margin = 115
$gutter = 70
$W = [double]$pres.PageSetup.SlideWidth
$colW = ($W - 2 * $margin - $gutter) / 2
$leftX = $margin

# Cuoi the muc 03: yTop(735) + 100 + 1260 = 2095. Caption ket thuc ~2135.
# Dat block moi tu 2190 den ~2900, van con du truoc day trang 3370.
$by = 2190
$bh = 700

$block = Add-Box $leftX $by $colW $bh $SOFT 0.06
$block.Name = 'M3_Evaluation_Block'

Add-Text ($leftX + 30) ($by + 18) ($colW - 60) 44 'ĐÁNH GIÁ & KIỂM CHỨNG' 25 $true $NAVY 1 1.0 | Out-Null

# Ba the nho ngang: so lieu kiem chung
$cards = @(
    @('MÔ HÌNH HÓA', '40 use case', 'Từ 3 vai trò chính', $NAVY),
    @('KIỂM THỬ', '4/4 ca đạt', 'Giá • lịch • tồn • đơn', $TEAL),
    @(' ĐỐI CHIẾU MỤC TIÊU', '1 nguồn dữ liệu', 'Tra cứu → đặt → nhận khách', $NAVY)
)
$cw = ($colW - 88) / 3
for ($i = 0; $i -lt 3; $i++) {
    $cx = $leftX + 30 + $i * ($cw + 14)
    $card = Add-Box $cx ($by + 82) $cw 180 $cards[$i][3] 0.10
    $card.Name = "M3_Eval_Card_$i"
    Add-Text ($cx + 14) ($by + 98) ($cw - 28) 34 $cards[$i][0] 18 $true $AMBER 2 1.0 | Out-Null
    Add-Text ($cx + 14) ($by + 140) ($cw - 28) 52 $cards[$i][1] 25 $true (RGBv 255 255 255) 2 1.0 | Out-Null
    Add-Text ($cx + 12) ($by + 200) ($cw - 24) 52 $cards[$i][2] 16 0 (RGBv 210 226 242) 2 1.1 | Out-Null
}

Add-Text ($leftX + 30) ($by + 286) ($colW - 60) 92 'Quy trình được kiểm chứng bằng 4 ca trọng yếu: lịch phòng theo đêm, tồn phòng sau trả, tính giá/giảm giá và tách trạng thái đơn – thanh toán.' 21 0 $DARK 1 1.18 | Out-Null
Add-Text ($leftX + 30) ($by + 392) ($colW - 60) 92 'Đối chiếu mục tiêu: dữ liệu dùng chung cho cả 3 vai trò; khách tra cứu – đặt – thanh toán, đối tác quét QR tiếp nhận, quản trị đối soát tập trung.' 21 0 $DARK 1 1.18 | Out-Null
Add-Text ($leftX + 30) ($by + 501) ($colW - 60) 92 'Giới hạn kiểm chứng: chưa đo độ lệch thực địa của chỉ hướng AR và chưa thống nhất hàm kiểm tra thời gian giữa các luồng.' 21 0 $MUTED 1 1.18 | Out-Null

$cap = Add-Text ($leftX + 30) ($by + 612) ($colW - 60) 34 'Hình 1b. Đối chiếu phương pháp với kết quả kiểm chứng (tổng hợp Chương 3–4).' 17 0 $MUTED 1 1.0
$cap.Name = 'M3_Eval_Caption'

$pres.Save()
$pres.SaveAs($pdf, 32)
$sl.Export($png, 'PNG')
$pres.Close()
$ppt.Quit()

Write-Output "DA_BO_SUNG_MUC_3: $file"
Write-Output "PDF: $pdf"
Write-Output "PREVIEW: $png"
