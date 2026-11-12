# 把 fonts/src/*.ttf 转成 fonts/fonts-data.js（base64），供 file:// 下直接用 <script> 加载。
# 新增字体：把 ttf 放进 fonts/src，命名为 <family>-<weight>.ttf，运行本脚本，再到 js/fonts.js 里登记。
$root = Split-Path -Parent $PSScriptRoot
$sb = New-Object System.Text.StringBuilder
[void]$sb.Append("window.SPF = window.SPF || {};`nSPF.fontData = {`n")
Get-ChildItem (Join-Path $root 'fonts\src\*.ttf') | Sort-Object Name | ForEach-Object {
  $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($_.FullName))
  [void]$sb.Append("  `"$($_.BaseName)`": `"$b64`",`n")
}
[void]$sb.Append("};`n")
$outFile = Join-Path $root 'fonts\fonts-data.js'
[IO.File]::WriteAllText($outFile, $sb.ToString(), (New-Object System.Text.UTF8Encoding $false))
Write-Output "written $outFile"
