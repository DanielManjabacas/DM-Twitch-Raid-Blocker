# Crea el .zip de la extension, listo para subirlo a Firefox Add-ons.
# Sin tildes a proposito: Windows PowerShell 5.1 lee mal los .ps1 en UTF-8 sin BOM.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem

$raiz = $PSScriptRoot
$incluir = 'manifest.json', 'content', 'popup', 'icons', 'LICENSE'

$manifest = [IO.File]::ReadAllText((Join-Path $raiz 'manifest.json')) | ConvertFrom-Json
$destino = Join-Path $raiz "dm-twitch-raid-blocker-$($manifest.version).zip"

$archivos = foreach ($nombre in $incluir) {
    $elemento = Get-Item -LiteralPath (Join-Path $raiz $nombre)
    if ($elemento.PSIsContainer) {
        Get-ChildItem -LiteralPath $elemento.FullName -Recurse -File |
            Where-Object { $_.Name -notin 'Thumbs.db', 'desktop.ini', '.DS_Store' }
    }
    else {
        $elemento
    }
}

if (Test-Path -LiteralPath $destino) { Remove-Item -LiteralPath $destino }

# No se usa Compress-Archive: en PowerShell 5.1 guarda las rutas con "\" y Mozilla las rechaza.
$zip = [IO.Compression.ZipFile]::Open($destino, 'Create')
try {
    foreach ($archivo in $archivos) {
        $ruta = $archivo.FullName.Substring($raiz.Length + 1).Replace('\', '/')
        [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $archivo.FullName, $ruta)
        Write-Host "  $ruta"
    }
}
finally {
    $zip.Dispose()
}

Write-Host "`nListo: $destino"
