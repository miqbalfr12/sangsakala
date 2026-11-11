<#
.SYNOPSIS
    Script Manajemen Semantic Versioning (SemVer 2.0.0) Sangsakala Monorepo
.DESCRIPTION
    Audit versi lokal (dari apps/*/package.json) vs VPS production, kalkulasi bump,
    sinkronisasi package.json, pencatatan CHANGELOG.md, dan sinkronisasi dari remote
    saat ada hotfix darurat di VPS.

.PARAMETER Action
    Aksi: status | sync | bump | tag-baseline
.PARAMETER Target
    App target: web | viewer | admin | api | socket | finance | wabot | all
.PARAMETER BumpType
    Tipe kenaikan: patch | minor | major
.PARAMETER Message
    Catatan rilis untuk commit, tag, dan CHANGELOG
.PARAMETER Push
    Langsung push commit & tags ke GitHub setelah bump
.PARAMETER SkipVPS
    Lewati pengecekan live VPS (hanya audit lokal)

.EXAMPLE
    .\version.ps1 status
    .\version.ps1 status -SkipVPS
    .\version.ps1 sync
    .\version.ps1 bump api patch -Message "fix SingleFlight lock edge-case"
    .\version.ps1 bump web minor -Message "tambah modul unduh sertifikat PDF" -Push
    .\version.ps1 tag-baseline
#>

[CmdletBinding()]
param(
    [Parameter(Position = 0)]
    [ValidateSet("status", "sync", "bump", "tag-baseline")]
    [string]$Action = "status",

    [Parameter(Position = 1)]
    [string]$Target = "all",

    [Parameter(Position = 2)]
    [ValidateSet("patch", "minor", "major")]
    [string]$BumpType = "patch",

    [Parameter(Position = 3)]
    [string]$Message = "Release update",

    [switch]$Push,
    [switch]$SkipVPS
)

# ============================================================
# KONFIGURASI DINAMIS
# ============================================================

# Root monorepo = 2 level di atas scripts/local/
$MONOREPO_ROOT = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path

function Find-SshKey {
    $envFile = Join-Path $MONOREPO_ROOT ".env.deploy"
    if (Test-Path $envFile) {
        $envContent = Get-Content $envFile -Raw
        if ($envContent -match '(?m)^SSH_KEY\s*=\s*(.+)$') {
            $keyFromEnv = $Matches[1].Trim().Trim('"').Trim("'")
            if (Test-Path $keyFromEnv) { return $keyFromEnv }
        }
    }

    $candidates = @(
        (Join-Path $MONOREPO_ROOT "sangsakala.pem"),
        (Join-Path (Split-Path $MONOREPO_ROOT) "sangsakala.pem"),
        "D:\Baelz\Unduhan\Fespati Stuff\Sangsakala\sangsakala.pem",
        (Join-Path $HOME ".ssh\sangsakala.pem"),
        (Join-Path $HOME ".ssh\id_rsa")
    )
    foreach ($path in $candidates) {
        if (Test-Path $path) { return $path }
    }
    return $null
}

$SSH_KEY          = Find-SshKey
$VPS_USER         = "sangsakala"
$VPS_HOST         = "103.175.220.11"
$API_VERSIONS_URL = "https://api.sangsakala.com/versions"

# Override dari .env.deploy
$envFile = Join-Path $MONOREPO_ROOT ".env.deploy"
if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        if ($_ -match '^\s*([^#][^=]+?)\s*=\s*(.+?)\s*$') {
            $key = $Matches[1].Trim()
            $val = $Matches[2].Trim().Trim('"').Trim("'")
            switch ($key) {
                "VPS_USER"            { $VPS_USER = $val }
                "VPS_HOST"            { $VPS_HOST = $val }
                "API_VERSIONS_URL"    { $API_VERSIONS_URL = $val }
            }
        }
    }
}

# ============================================================
# DEFINISI APP MONOREPO
# ============================================================

$Apps = [ordered]@{
    "web"     = @{ Name = "@sangsakala/web";     AppDir = "apps/web";     VpsKey = "web";     Baseline = "3.0.0" }
    "viewer"  = @{ Name = "@sangsakala/viewer";  AppDir = "apps/viewer";  VpsKey = "viewer";  Baseline = "3.0.0" }
    "admin"   = @{ Name = "@sangsakala/admin";   AppDir = "apps/admin";   VpsKey = "admin";   Baseline = "3.0.0" }
    "api"     = @{ Name = "@sangsakala/api";     AppDir = "apps/api";     VpsKey = "api";     Baseline = "3.0.0" }
    "socket"  = @{ Name = "@sangsakala/socket";  AppDir = "apps/socket";  VpsKey = "socket";  Baseline = "3.0.0" }
    "finance" = @{ Name = "@sangsakala/finance"; AppDir = "apps/finance"; VpsKey = "finance"; Baseline = "3.0.0" }
    "wabot"   = @{ Name = "@sangsakala/wabot";   AppDir = "apps/wabot";   VpsKey = "wabot";   Baseline = "3.0.0" }
}

# ============================================================
# HELPER FUNCTIONS
# ============================================================

function Get-LocalVersion {
    param([string]$AppDir)
    $pkgPath = Join-Path $MONOREPO_ROOT "$AppDir\package.json"
    if (-not (Test-Path $pkgPath)) { return $null }
    $pkg = Get-Content $pkgPath -Raw | ConvertFrom-Json
    return $pkg.version
}

function Set-LocalVersion {
    param([string]$AppDir, [string]$NewVersion)
    $pkgPath = Join-Path $MONOREPO_ROOT "$AppDir\package.json"
    if (-not (Test-Path $pkgPath)) {
        Write-Host "[WARN] $pkgPath tidak ditemukan" -ForegroundColor DarkYellow
        return
    }
    $content = Get-Content $pkgPath -Raw
    $updated = $content -replace '"version"\s*:\s*"[^"]*"', """version"": ""$NewVersion"""
    Set-Content -Path $pkgPath -Value $updated -NoNewline
}

function Get-BumpedVersion {
    param([string]$Current, [string]$BumpType)
    $parts = $Current -split '\.'
    $major = [int]$parts[0]; $minor = [int]$parts[1]; $patch = [int]$parts[2]
    switch ($BumpType) {
        "major" { return "$($major+1).0.0" }
        "minor" { return "$major.$($minor+1).0" }
        "patch" { return "$major.$minor.$($patch+1)" }
    }
    return $Current
}

function Get-VpsVersions {
    # Coba API /versions
    try {
        $resp = Invoke-RestMethod -Uri $API_VERSIONS_URL -TimeoutSec 8
        return $resp
    } catch {}

    # Fallback: SSH version.sh json
    if ($SSH_KEY -and (Test-Path $SSH_KEY)) {
        try {
            $jsonStr = ssh -i $SSH_KEY -o StrictHostKeyChecking=no -o ConnectTimeout=8 `
                "${VPS_USER}@${VPS_HOST}" "/home/sangsakala/sangsakala/scripts/vps/version.sh json" 2>$null
            if ($jsonStr) { return ($jsonStr | ConvertFrom-Json) }
        } catch {}
    }

    return $null
}

function Compare-Versions {
    param([string]$Local, [string]$Vps)
    if (-not $Local) { return "LOCAL_MISSING" }
    if (-not $Vps)   { return "VPS_UNKNOWN" }
    $l = [Version]$Local
    $v = [Version]$Vps
    if ($l -gt $v)  { return "AHEAD" }
    if ($l -lt $v)  { return "BEHIND" }
    return "SYNC"
}

# ============================================================
# ACTION: STATUS
# ============================================================

function Invoke-Status {
    Write-Host ""
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "  Sangsakala Monorepo — Version Matrix" -ForegroundColor Cyan
    Write-Host "  Root: $MONOREPO_ROOT" -ForegroundColor DarkGray
    Write-Host "============================================================" -ForegroundColor Cyan

    $vpsData = $null
    if (-not $SkipVPS) {
        Write-Host "Mengambil data versi dari VPS..." -ForegroundColor DarkGray
        $vpsData = Get-VpsVersions
        if (-not $vpsData) {
            Write-Host "[WARN] Tidak dapat terhubung ke VPS, tampil local-only" -ForegroundColor DarkYellow
        }
    }

    $header = "{0,-12} {1,-12} {2,-12} {3,-10}" -f "APP", "LOCAL", "VPS", "STATUS"
    Write-Host $header -ForegroundColor White
    Write-Host ("-" * 50)

    foreach ($appKey in $Apps.Keys) {
        $app     = $Apps[$appKey]
        $local   = Get-LocalVersion -AppDir $app.AppDir
        $vps     = if ($vpsData) { $vpsData.($app.VpsKey) } else { $null }
        $status  = Compare-Versions -Local $local -Vps $vps

        $localStr = if ($local) { "v$local" } else { "N/A" }
        $vpsStr   = if ($vps)   { "v$vps"   } else { "---" }

        $color = switch ($status) {
            "SYNC"          { "Green" }
            "AHEAD"         { "Yellow" }
            "BEHIND"        { "Red" }
            "VPS_UNKNOWN"   { "DarkGray" }
            "LOCAL_MISSING" { "DarkYellow" }
            default         { "White" }
        }

        $row = "{0,-12} {1,-12} {2,-12} {3,-10}" -f $appKey, $localStr, $vpsStr, $status
        Write-Host $row -ForegroundColor $color
    }

    Write-Host ""
    if (-not $SSH_KEY) {
        Write-Host "[WARN] SSH Key tidak ditemukan. Tambahkan sangsakala.pem atau set SSH_KEY di .env.deploy" -ForegroundColor DarkYellow
    }
}

# ============================================================
# ACTION: SYNC (Tarik hotfix VPS -> lokal)
# ============================================================

function Invoke-Sync {
    Write-Host "[sync] Menarik perubahan terbaru dari GitHub..." -ForegroundColor Cyan
    Push-Location $MONOREPO_ROOT
    git fetch origin
    git pull origin main
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[OK] Sync berhasil" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Sync gagal" -ForegroundColor Red
    }
    Pop-Location
}

# ============================================================
# ACTION: BUMP
# ============================================================

function Invoke-Bump {
    # Tentukan daftar app
    $targetList = if ($Target -eq "all") { @($Apps.Keys) } `
                  elseif ($Apps.ContainsKey($Target)) { @($Target) } `
                  else { Write-Host "[FAIL] Target '$Target' tidak dikenal" -ForegroundColor Red; return }

    foreach ($appKey in $targetList) {
        $app     = $Apps[$appKey]
        $current = Get-LocalVersion -AppDir $app.AppDir

        if (-not $current) {
            Write-Host "[WARN] $($app.AppDir)/package.json tidak ditemukan, skip" -ForegroundColor DarkYellow
            continue
        }

        $newVer = Get-BumpedVersion -Current $current -BumpType $BumpType
        Write-Host "[bump] $appKey: $current -> $newVer ($BumpType)" -ForegroundColor Yellow

        Set-LocalVersion -AppDir $app.AppDir -NewVersion $newVer

        # Update CHANGELOG.md
        $changelogPath = Join-Path $MONOREPO_ROOT "$($app.AppDir)\CHANGELOG.md"
        $dateStr       = Get-Date -Format "yyyy-MM-dd"
        $entry         = "## [$newVer] - $dateStr`n`n### Changed`n- $Message`n`n"
        if (Test-Path $changelogPath) {
            $existing = Get-Content $changelogPath -Raw
            Set-Content -Path $changelogPath -Value ($entry + $existing) -NoNewline
        } else {
            Set-Content -Path $changelogPath -Value "# Changelog`n`n$entry" -NoNewline
        }
        Write-Host "[OK] CHANGELOG.md diperbarui" -ForegroundColor Green

        if ($Push) {
            Push-Location $MONOREPO_ROOT
            git add "$($app.AppDir)/package.json" "$($app.AppDir)/CHANGELOG.md"
            git commit -m "chore($appKey): bump version to $newVer - $Message"
            $tagName = "$appKey@$newVer"
            git tag $tagName
            git push origin main
            git push origin $tagName
            Write-Host "[OK] Pushed & tagged: $tagName" -ForegroundColor Green
            Pop-Location
        }
    }
}

# ============================================================
# ACTION: TAG-BASELINE (tandai v3.0.0 sebagai titik awal)
# ============================================================

function Invoke-TagBaseline {
    Write-Host "[tag-baseline] Menandai baseline v3.0.0 untuk semua app..." -ForegroundColor Cyan
    Push-Location $MONOREPO_ROOT

    foreach ($appKey in $Apps.Keys) {
        $app = $Apps[$appKey]
        $tagName = "$appKey@$($app.Baseline)"
        git tag $tagName 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "[OK] Tag: $tagName" -ForegroundColor Green
        } else {
            Write-Host "[INFO] Tag $tagName sudah ada" -ForegroundColor DarkGray
        }
    }

    if ($Push) {
        git push origin --tags
        Write-Host "[OK] Semua tags dipush ke GitHub" -ForegroundColor Green
    } else {
        Write-Host "[INFO] Gunakan -Push untuk push tags ke GitHub" -ForegroundColor DarkGray
    }
    Pop-Location
}

# ============================================================
# DISPATCH
# ============================================================

switch ($Action) {
    "status"       { Invoke-Status }
    "sync"         { Invoke-Sync }
    "bump"         { Invoke-Bump }
    "tag-baseline" { Invoke-TagBaseline }
}
