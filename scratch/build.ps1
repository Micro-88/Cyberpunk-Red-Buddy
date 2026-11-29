$b64 = Get-Content "scratch\images_b64.json" -Raw | ConvertFrom-Json
$template = [System.IO.File]::ReadAllText((Resolve-Path "scratch\template.html"), [System.Text.Encoding]::UTF8)

$template = $template.Replace("{{LOGO_B64}}", $b64.logo)
$template = $template.Replace("{{HERO_B64}}", $b64.hero)
$template = $template.Replace("{{SKYLINE_B64}}", $b64.skyline)
$template = $template.Replace("{{CARD_FACTIONS_B64}}", $b64.card_factions)
$template = $template.Replace("{{CARD_INVENTORY_B64}}", $b64.card_inventory)
$template = $template.Replace("{{CARD_WEAPONS_B64}}", $b64.card_weapons)
$template = $template.Replace("{{MAP_B64}}", $b64.map)

[System.IO.File]::WriteAllText((Join-Path (Get-Location) "index.html"), $template, [System.Text.Encoding]::UTF8)
Write-Output "Successfully built index.html. File size: $((Get-Item 'index.html').Length) bytes"
