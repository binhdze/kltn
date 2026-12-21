# Don danh cac shape duoc them boi _fix_poster.ps1 khi chay nhieu lan
$ErrorActionPreference='Stop'
$src='C:\Users\Binh\Desktop\KLTN\VinTravel\docs\VinTravel - Poster.pptx'
$ppt=New-Object -ComObject PowerPoint.Application
$pres=$ppt.Presentations.Open($src,$false,$false,$false)
$s=$pres.Slides.Item(1)

# Xoa het cac shape them moi (se chay lai script mot lan cuoi)
$targets=@()
foreach($sh in $s.Shapes){
  if($sh.Name -like '_TECH_*' -or $sh.Name -like '_REF5*' -or $sh.Name -like '_REF6*' -or $sh.Name -like '_RESULT_*'){ $targets += $sh }
  elseif($sh.Name -like 'TextBox *'){
    $t=''
    if($sh.HasTextFrame -eq -1 -and $sh.TextFrame.HasText -eq -1){ $t=$sh.TextFrame.TextRange.Text.Trim() }
    if($t -match '^(Dữ liệu quan hệ|MySQL liên kết|Phân quyền theo|Máy chủ kiểm tra|Xử lý ngôn ngữ|Gemini tách|Thực tế tăng cường \(AR\)|Mũi tên trên camera)'){ $targets += $sh }
  }
}
"Xoa: " + $targets.Count
foreach($sh in $targets){ try{$sh.Delete()}catch{} }

# Xoa cac shape '29/35' trung (giu mot)
$pass=@()
foreach($sh in $s.Shapes){
  if($sh.HasTextFrame -eq -1 -and $sh.TextFrame.HasText -eq -1 -and $sh.TextFrame.TextRange.Text.Trim() -eq '29/35'){ $pass += $sh }
}
if($pass.Count -gt 1){ for($i=1;$i -lt $pass.Count;$i++){ $pass[$i].Delete() }; "Xoa them 29/35: " + ($pass.Count-1) }

"Con lai: " + $s.Shapes.Count
$pres.Save()
$pres.Close()
$ppt.Quit()
