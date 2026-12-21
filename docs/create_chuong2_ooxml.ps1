$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$jsonPath = Join-Path $PSScriptRoot 'chuong2_content.json'
$docPath = Join-Path $PSScriptRoot 'CHUONG_2_CO_SO_LY_THUYET_VinTravel.docx'
$data = Get-Content -Raw -Encoding UTF8 $jsonPath | ConvertFrom-Json

function XmlEscape([string]$text) {
    return $text.Replace('&', '&amp;').Replace('<', '&lt;').Replace('>', '&gt;').Replace('"', '&quot;')
}

function RunXml([string]$text, [bool]$bold = $false, [int]$size = 26) {
    $b = if ($bold) { '<w:b/>' } else { '' }
    return '<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>' + $b + '<w:sz w:val="' + $size + '"/><w:szCs w:val="' + $size + '"/></w:rPr><w:t xml:space="preserve">' + (XmlEscape $text) + '</w:t></w:r>'
}

function ParaXml([string]$text, [string]$kind = 'body') {
    if ($kind -eq 'title') {
        $pPr = '<w:pPr><w:jc w:val="center"/><w:spacing w:after="240"/><w:keepNext/></w:pPr>'
        return '<w:p>' + $pPr + (RunXml $text $true 32) + '</w:p>'
    }
    if ($kind -eq 'heading') {
        $pPr = '<w:pPr><w:spacing w:before="240" w:after="120"/><w:keepNext/></w:pPr>'
        return '<w:p>' + $pPr + (RunXml $text $true 26) + '</w:p>'
    }
    $pPr = '<w:pPr><w:ind w:firstLine="360"/><w:spacing w:after="120" w:line="360" w:lineRule="auto"/></w:pPr>'
    $colon = $text.IndexOf(':')
    if ($colon -ge 0) {
        $lead = $text.Substring(0, $colon + 1)
        $rest = $text.Substring($colon + 1)
        return '<w:p>' + $pPr + (RunXml $lead $true 26) + (RunXml $rest $false 26) + '</w:p>'
    }
    return '<w:p>' + $pPr + (RunXml $text $false 26) + '</w:p>'
}

$body = ''
$body += ParaXml $data.title 'title'
$body += ParaXml $data.intro 'body'
foreach ($section in $data.sections) {
    $body += ParaXml $section.heading 'heading'
    foreach ($bullet in $section.bullets) {
        $body += ParaXml ($bullet.label + ': ' + $bullet.text) 'body'
    }
}

$documentXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + $body + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1417" w:right="1417" w:bottom="1417" w:left="1417" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>'

$stylesXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>'

$contentTypesXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'

$relsXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'

$docRelsXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'

if (Test-Path $docPath) { Remove-Item $docPath -Force }
$zip = [System.IO.Compression.ZipFile]::Open($docPath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    $utf8 = New-Object System.Text.UTF8Encoding($false)
    foreach ($entry in @(
        @{ Name = '[Content_Types].xml'; Content = $contentTypesXml },
        @{ Name = '_rels/.rels'; Content = $relsXml },
        @{ Name = 'word/document.xml'; Content = $documentXml },
        @{ Name = 'word/styles.xml'; Content = $stylesXml },
        @{ Name = 'word/_rels/document.xml.rels'; Content = $docRelsXml }
    )) {
        $item = $zip.CreateEntry($entry.Name, [System.IO.Compression.CompressionLevel]::Optimal)
        $stream = $item.Open()
        $bytes = $utf8.GetBytes($entry.Content)
        $stream.Write($bytes, 0, $bytes.Length)
        $stream.Dispose()
    }
} finally {
    $zip.Dispose()
}

$info = Get-Item $docPath
Write-Output ($docPath + '|' + $info.Length)
