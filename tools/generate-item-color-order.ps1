# Regenerate the color layouts after changing the item lists or sprites.
# Requires Node.js and Windows PowerShell / System.Drawing.
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
Add-Type -AssemblyName System.Drawing

$activeIds = @{}
Get-Content 'data/active_items.tsv' | ForEach-Object { $activeIds[($_ -split "`t")[0]] = $true }
$itemIds = @(Get-Content 'data/items.tsv' | ForEach-Object { ($_ -split "`t")[0] })
$trinketIds = @(Get-Content 'data/trinkets.tsv' | Select-Object -Skip 1 | ForEach-Object { ($_ -split "`t")[0] })
$groups = @(
    @{ name = 'items'; ids = @($itemIds | Where-Object { -not $activeIds.ContainsKey($_) }); columns = 30; output = 'data/item_color_order.json' },
    @{ name = 'active'; ids = @($itemIds | Where-Object { $activeIds.ContainsKey($_) }); columns = 30; output = 'data/active_color_order.json' },
    @{ name = 'trinkets'; ids = $trinketIds; columns = 13; output = 'data/trinket_color_order.json' }
)
foreach ($group in $groups) {
    $colors = @(
      foreach ($id in $group.ids) {
        $path = if ($group.name -eq 'trinkets') { "data/icons/$id.png" } else { "data/items/collectibles_$($id.PadLeft(3, '0')).png" }
        $image = [System.Drawing.Bitmap]::FromFile((Resolve-Path $path))
        try {
            $red = 0.0; $green = 0.0; $blue = 0.0; $total = 0.0
            for ($y = 0; $y -lt $image.Height; $y++) {
                for ($x = 0; $x -lt $image.Width; $x++) {
                    $pixel = $image.GetPixel($x, $y)
                    if ($pixel.A -eq 0) { continue }
                    $maximum = [Math]::Max($pixel.R, [Math]::Max($pixel.G, $pixel.B))
                    $minimum = [Math]::Min($pixel.R, [Math]::Min($pixel.G, $pixel.B))
                    $saturation = if ($maximum) { ($maximum - $minimum) / $maximum } else { 0 }
                    # Keep dark surfaces significant while slightly reducing the
                    # influence of outlines and favoring visible color accents.
                    $weight = ($pixel.A / 255.0) * (0.65 + 0.35 * $maximum / 255.0) * (0.65 + 0.35 * $saturation)
                    $red += $pixel.R * $weight; $green += $pixel.G * $weight; $blue += $pixel.B * $weight; $total += $weight
                }
            }
            if (-not $total) { throw "Sprite has no visible pixels: $path" }
            @{ id = [int]$id; rgb = @(($red / $total), ($green / $total), ($blue / $total)) }
        } finally { $image.Dispose() }
      }
    )
    ConvertTo-Json -InputObject $colors -Depth 3 -Compress | node 'tools/sort-item-colors.js' $group.columns $group.output
    if ($LASTEXITCODE -ne 0) { throw "Could not generate $($group.name) color order." }
}
