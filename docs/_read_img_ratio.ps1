$ErrorActionPreference='Stop'
$ppt=New-Object -ComObject PowerPoint.Application
$pres=$ppt.Presentations.Open('C:\Users\Binh\Desktop\KLTN\VinTravel\docs\VinTravel - Poster.pptx',$true,$false,$false)
$s=$pres.Slides.Item(1)
foreach($sh in $s.Shapes){ if($sh.Type -eq 13 -and $sh.Name -match 'Kiến trúc|Use Case tổng quát'){ "$($sh.Name) => W=$([math]::Round($sh.Width)) H=$([math]::Round($sh.Height)) ratio=$([math]::Round($sh.Width/$sh.Height,3))" } }
$pres.Close();$ppt.Quit()
