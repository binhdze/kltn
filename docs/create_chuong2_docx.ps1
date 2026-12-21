$ErrorActionPreference = 'Stop'
$jsonPath = Join-Path $PSScriptRoot 'chuong2_content.json'
$docPath = Join-Path $PSScriptRoot 'CHUONG_2_CO_SO_LY_THUYET_VinTravel.docx'
$data = Get-Content -Raw -Encoding UTF8 $jsonPath | ConvertFrom-Json

$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
$doc = $word.Documents.Add()

$page = $doc.PageSetup
$page.PageWidth = $word.CentimetersToPoints(21)
$page.PageHeight = $word.CentimetersToPoints(29.7)
$page.TopMargin = $word.CentimetersToPoints(2.5)
$page.BottomMargin = $word.CentimetersToPoints(2.5)
$page.LeftMargin = $word.CentimetersToPoints(2.5)
$page.RightMargin = $word.CentimetersToPoints(2.5)

function Add-Paragraph([string]$text, [string]$kind = 'body') {
    $range = $doc.Content
    $range.Collapse(0)
    $range.InsertAfter($text)
    $p = $doc.Paragraphs.Item($doc.Paragraphs.Count)
    $p.Range.Font.Name = 'Times New Roman'
    $p.Range.Font.Size = 13
    $p.Format.LineSpacingRule = 1
    $p.Format.LineSpacing = 1.5
    $p.Format.FirstLineIndent = $word.CentimetersToPoints(0.5)
    $p.Format.SpaceAfter = 6
    $p.Format.SpaceBefore = 0

    if ($kind -eq 'title') {
        $p.Range.Font.Bold = $true
        $p.Range.Font.Size = 16
        $p.Range.ParagraphFormat.Alignment = 1
        $p.Format.FirstLineIndent = 0
        $p.Format.SpaceAfter = 12
    } elseif ($kind -eq 'heading') {
        $p.Range.Font.Bold = $true
        $p.Format.FirstLineIndent = 0
        $p.Format.SpaceBefore = 12
        $p.Format.SpaceAfter = 6
        $p.Format.KeepWithNext = $true
    }

    if ($kind -eq 'body') {
        $colon = $text.IndexOf(':')
        if ($colon -ge 0) {
            $leadRange = $doc.Range($p.Range.Start, $p.Range.Start + $colon + 1)
            $leadRange.Font.Bold = $true
        }
    }
    return $p
}

Add-Paragraph -text $data.title -kind 'title'
Add-Paragraph -text $data.intro

foreach ($section in $data.sections) {
    Add-Paragraph -text $section.heading -kind 'heading'
    foreach ($bullet in $section.bullets) {
        Add-Paragraph -text ($bullet.label + ': ' + $bullet.text) -kind 'body'
    }
}

$doc.SaveAs2($docPath, 16)
$doc.Close()
$word.Quit()
[System.Runtime.InteropServices.Marshal]::ReleaseComObject($doc) | Out-Null
[System.Runtime.InteropServices.Marshal]::ReleaseComObject($word) | Out-Null
Write-Output $docPath
