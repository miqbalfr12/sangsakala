<#
.SYNOPSIS
    Script Manajemen Semantic Versioning (SemVer 2.0.0) Ekosistem Sangsakala & Sinkronisasi VPS
.DESCRIPTION
    Mengelola audit versi lokal vs VPS, kalkulasi bump (patch/minor/major), sinkronisasi package.json,
    pencatatan CHANGELOG.md, serta sinkronisasi otomatis dari remote/VPS ke lokal saat ada hotfix darurat.

.PARAMETER Action
    Aksi yang akan dijalankan: status | sync | bump | tag-baseline
.PARAMETER Target
    Target sub-project: web | score | admin | api | socket | wabot | all
.PARAMETER BumpType
    Tipe kenaikan versi: patch | minor | major
.PARAMETER Message
    Catatan rilis singkat untuk commit, tag, dan CHANGELOG
.PARAMETER Push
    Switch untuk langsung push commit dan git tags ke origin GitHub
.PARAMETER SkipVPS
    Lewati pengecekan live VPS (hanya audit lokal)

.EXAMPLE
    .\version.ps1 status
    .\version.ps1 sync
    .\version.ps1 tag-baseline
    .\version.ps1 bump api patch -Message "fix SingleFlight lock edge-case"
    .\version.ps1 bump web minor -Message "tambah modul unduh sertifikat PDF" -Push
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

$SSH_KEY = "D:\Baelz\Unduhan\Fespati Stuff\Sangsakala\sangsakala.pem"
$VPS_USER = "sangsakala"
$VPS_HOST = "103.175.220.11"
$API_VERSIONS_URL = "https://api.sangsakala.com/versions"

$Projects = [ordered]@{
    "web" = @{
        Name      = "sangsakala-web"
        LocalPath = "sangsakala-web"
        Branch    = "main"
        Repo      = "miqbalfr12/sangsakala-web"
    }
    "score" = @{
        Name      = "score-viewer"
        LocalPath = "score-viewer"
        Branch    = "master"
        Repo      = "miqbalfr12/score-viewer-sangsakala"
    }
    "admin" = @{
        Name      = "sangsakala-admin"
        LocalPath = "sangsakala-admin"
        Branch    = "master"
        Repo      = "miqbalfr12/sangsakala-admin"
    }
    "api" = @{
        Name      = "sangsakala-api"
        LocalPath = "sangsakala-api"
        Branch    = "master"
        Repo      = "miqbalfr12/sangsakala-api"
    }
    "socket" = @{
        Name      = "sangsakala-socket"
        LocalPath = "sangsakala-socket"
        Branch    = "master"
        Repo      = "miqbalfr12/sangsakala-socket"
    }
    "wabot" = @{
        Name      = "sangsakala-wabot"
        LocalPath = "sangsakala-wabot"
        Branch    = "master"
        Repo      = "miqbalfr12/sangsakala-wabot"
    }
    "finance" = @{
        Name      = "sangsakala-finance"
        LocalPath = "sangsakala-finance"
        Branch    = "master"
        Repo      = "miqbalfr12/sangsakala-finance"
    }
}

function Get-SemVerParts([string]$v) {
    if (-not $v) { return $null }
    $clean = $v.Trim().TrimStart('v')
    if ($clean -match '^(\d+)\.(\d+)\.(\d+)$') {
        return @{
            Major = [int]$matches[1]
            Minor = [int]$matches[2]
            Patch = [int]$matches[3]
            Clean = $clean
        }
    }
    return $null
}

function Calculate-Bump([string]$currentVer, [string]$type) {
    $parts = Get-SemVerParts $currentVer
    if (-not $parts) {
        throw "Versi saat ini '$currentVer' tidak valid SemVer (format harus X.Y.Z)!"
    }
    switch ($type.ToLower()) {
        "major" { return "$($parts.Major + 1).0.0" }
        "minor" { return "$($parts.Major).$($parts.Minor + 1).0" }
        "patch" { return "$($parts.Major).$($parts.Minor).$($parts.Patch + 1)" }
        default { throw "BumpType '$type' tidak dikenal!" }
    }
}

function Get-VPSStatus {
    # 1. Coba via SSH (Audit mendalam dari /home/sangsakala/version.sh json)
    if (Test-Path $SSH_KEY) {
        try {
            $raw = & ssh -i $SSH_KEY -o StrictHostKeyChecking=no -o ConnectTimeout=4 -o BatchMode=yes "${VPS_USER}@${VPS_HOST}" "bash /home/sangsakala/version.sh json" 2>$null
            if ($raw) {
                $text = ($raw -join "`n").Trim()
                if ($text.StartsWith("{") -and $text.EndsWith("}")) {
                    return ($text | ConvertFrom-Json)
                }
            }
        } catch {}
    }

    # 2. Fallback via HTTP REST API
    try {
        $res = Invoke-RestMethod -Uri $API_VERSIONS_URL -TimeoutSec 3 -ErrorAction SilentlyContinue
        if ($res.success -and $res.versions) {
            return $res.versions
        }
    } catch {}

    return $null
}

function Show-Status {
    $vpsData = if (-not $SkipVPS) { Get-VPSStatus } else { $null }
    $vpsOnline = ($null -ne $vpsData)

    $title = if ($vpsOnline) {
        "`n=== [STATUS SEMANTIC VERSIONING SANGSAKALA (LOCAL vs VPS PRODUCTION)] ==="
    } else {
        "`n=== [STATUS SEMANTIC VERSIONING SANGSAKALA (v2.x SSOT - LOCAL ONLY)] ==="
    }
    Write-Host $title -ForegroundColor Cyan

    $rows = [System.Collections.Generic.List[PSCustomObject]]::new()
    $behindCount = 0
    $aheadCount = 0

    foreach ($k in $Projects.Keys) {
        $p = $Projects[$k]
        $local = $p.LocalPath
        $pkgPath = Join-Path $local "package.json"
        $clPath = Join-Path $local "CHANGELOG.md"

        $pkgVer = "N/A"
        if (Test-Path $pkgPath) {
            try {
                $json = Get-Content $pkgPath -Raw | ConvertFrom-Json
                if ($json.version) { $pkgVer = "v$($json.version)" }
            } catch {
                $pkgVer = "ERROR"
            }
        }

        $latestTag = "none"
        $gitStatus = "clean"
        if (Test-Path (Join-Path $local ".git")) {
            $tags = git -C $local tag --sort=-creatordate -l "v*"
            if ($tags) {
                $latestTag = ($tags -split "`r?`n")[0]
            }
            $diff = git -C $local status --porcelain
            if ($diff) {
                $gitStatus = "dirty (modified)"
            }
        }

        $hasChangelog = if (Test-Path $clPath) { "Yes" } else { "No" }

        $vpsVer = "N/A"
        $vpsPm2 = "N/A"
        $syncStatus = "LOCAL ONLY"

        if ($vpsOnline -and $vpsData.$k) {
            $vpsVer = $vpsData.$k.version
            if ($vpsData.$k.pm2) {
                $vpsPm2 = $vpsData.$k.pm2
            }

            if ($pkgVer -eq $vpsVer) {
                $syncStatus = "SYNC"
            } elseif ($pkgVer -ne "N/A" -and $vpsVer -ne "N/A") {
                $lParts = Get-SemVerParts $pkgVer
                $vParts = Get-SemVerParts $vpsVer
                if ($lParts -and $vParts) {
                    $lVal = ($lParts.Major * 10000) + ($lParts.Minor * 100) + $lParts.Patch
                    $vVal = ($vParts.Major * 10000) + ($vParts.Minor * 100) + $vParts.Patch
                    if ($lVal -gt $vVal) {
                        $syncStatus = "AHEAD (Need Deploy)"
                        $aheadCount++
                    } elseif ($lVal -lt $vVal) {
                        $syncStatus = "BEHIND (Need Pull!)"
                        $behindCount++
                    } else {
                        $syncStatus = "MISMATCH"
                    }
                } else {
                    $syncStatus = "DIFF"
                }
            }
        }

        if ($vpsOnline) {
            $rows.Add([PSCustomObject]@{
                Key        = $k
                Project    = $p.Name
                Branch     = $p.Branch
                LocalVer   = $pkgVer
                VpsVer     = $vpsVer
                LatestTag  = $latestTag
                Sync       = $syncStatus
                GitStatus  = $gitStatus
                VPS_PM2    = $vpsPm2
            })
        } else {
            $rows.Add([PSCustomObject]@{
                Key        = $k
                Project    = $p.Name
                Branch     = $p.Branch
                Version    = $pkgVer
                LatestTag  = $latestTag
                GitStatus  = $gitStatus
                Changelog  = $hasChangelog
            })
        }
    }

    $rows | Format-Table -AutoSize
    Write-Host ""

    if ($behindCount -gt 0) {
        Write-Host "[PERINGATAN] Terdapat $behindCount subproject dengan versi lokal tertinggal (BEHIND) dari VPS!" -ForegroundColor Red
        Write-Host "Jalankan '.\version.ps1 sync' untuk menarik (git pull) pembaruan darurat dari VPS/GitHub.`n" -ForegroundColor Yellow
    }
}

function Sync-FromVPS {
    Write-Host "`n=== [SINKRONISASI EKOSISTEM SANGSAKALA: VPS/GITHUB -> LOKAL] ===" -ForegroundColor Cyan
    Write-Host "Mengambil status remote terbaru dari origin (git fetch --tags)..." -ForegroundColor Gray

    $pulledCount = 0

    foreach ($k in $Projects.Keys) {
        $p = $Projects[$k]
        $local = $p.LocalPath
        $branch = $p.Branch

        if (-not (Test-Path (Join-Path $local ".git"))) { continue }

        Write-Host "`n-> [$($p.Name)] Memeriksa remote origin ($branch)..." -ForegroundColor Magenta
        git -C $local fetch origin $branch --tags 2>$null

        $behind = [int]((& git -C $local rev-list --count HEAD..origin/$branch 2>$null) -replace "\r?\n", "").Trim()
        $ahead  = [int]((& git -C $local rev-list --count origin/$branch..HEAD 2>$null) -replace "\r?\n", "").Trim()

        if ($behind -gt 0) {
            Write-Host "   [BEHIND] Tertinggal $behind commit dari remote! Menjalankan git pull origin $branch..." -ForegroundColor Yellow
            $pullOut = git -C $local pull origin $branch 2>&1
            Write-Host "   [OK] $pullOut" -ForegroundColor Green
            $pulledCount++
        } elseif ($ahead -gt 0) {
            Write-Host "   [AHEAD] Lokal lebih maju $ahead commit dari remote (siap dideploy)." -ForegroundColor Cyan
        } else {
            Write-Host "   [UP-TO-DATE] Repositori sudah sejajar dengan remote GitHub & VPS." -ForegroundColor Gray
        }
    }

    Write-Host "`n[SELESAI] Sinkronisasi selesai! $pulledCount repositori ditarik ke versi terbaru.`n" -ForegroundColor Green
    Show-Status
}

function Tag-Baseline {
    Write-Host "`n=== [MEMBUAT GIT TAG BASELINE v2.0.0 DI SELURUH REPO] ===" -ForegroundColor Cyan
    foreach ($k in $Projects.Keys) {
        $p = $Projects[$k]
        $local = $p.LocalPath
        $pkgPath = Join-Path $local "package.json"

        if (-not (Test-Path $pkgPath)) { continue }
        $json = Get-Content $pkgPath -Raw | ConvertFrom-Json
        $ver = $json.version
        if (-not $ver) { continue }

        $tag = "v$ver"
        $existingTags = git -C $local tag -l $tag
        if ($existingTags -contains $tag) {
            Write-Host "-> [$($p.Name)] Tag $tag sudah ada, melewati." -ForegroundColor Yellow
        } else {
            Write-Host "-> [$($p.Name)] Membuat git tag $tag..." -ForegroundColor Green
            $tagMsg = "Release $($tag): Sangsakala Gen-2 Architecture Baseline (PostgreSQL 16 SSOT)"
            git -C $local tag -a $tag -m $tagMsg
            if ($Push) {
                Write-Host "   Pushing tag $tag ke GitHub ($($p.Branch))..." -ForegroundColor Gray
                git -C $local push origin $tag
            }
        }
    }
    Write-Host "`n[SUCCESS] Pembuatan baseline tags selesai!`n" -ForegroundColor Green
}

function Bump-Project {
    param(
        [string]$ProjectKey,
        [string]$Type,
        [string]$Msg,
        [bool]$DoPush
    )

    $p = $Projects[$ProjectKey]
    $local = $p.LocalPath
    $pkgPath = Join-Path $local "package.json"
    $clPath = Join-Path $local "CHANGELOG.md"

    if (-not (Test-Path $pkgPath)) {
        Write-Host "[ERROR] package.json tidak ditemukan di: $local" -ForegroundColor Red
        return
    }

    $rawContent = Get-Content $pkgPath -Raw
    $json = $rawContent | ConvertFrom-Json
    $oldVer = $json.version
    if (-not $oldVer) { $oldVer = "2.0.0" }

    $newVer = Calculate-Bump $oldVer $Type
    $newTag = "v$newVer"

    Write-Host "`n-> Memproses [$($p.Name)]: v$oldVer -> $newTag ($($Type.ToUpper()))" -ForegroundColor Magenta

    # 1. Update package.json dengan regex untuk menjaga format indentation
    $newRaw = [System.Text.RegularExpressions.Regex]::Replace($rawContent, '("version"\s*:\s*")[^"]+(")', "`${1}$newVer`${2}")
    $utf8NoBom = New-Object System.Text.UTF8Encoding($False)
    [System.IO.File]::WriteAllText((Resolve-Path $pkgPath), $newRaw, $utf8NoBom)
    Write-Host "   [OK] Diperbarui package.json ke $newVer" -ForegroundColor Green

    # 2. Update CHANGELOG.md jika ada
    if (Test-Path $clPath) {
        $today = (Get-Date).ToString("yyyy-MM-dd")
        $clContent = Get-Content $clPath -Raw
        $entryHeader = "## [$newVer] - $today"
        if ($clContent -notmatch "\[$newVer\]") {
            $entry = "`n$entryHeader`n### Changed`n- $Msg`n"
            $pattern = '(# Changelog[\s\S]*?adheres to \[Semantic Versioning\][^\r\n]*\r?\n)'
            if ($clContent -match $pattern) {
                $clContent = [System.Text.RegularExpressions.Regex]::Replace($clContent, $pattern, "`${1}$entry")
            } else {
                $clContent = "$entry`n" + $clContent
            }
            $utf8NoBom = New-Object System.Text.UTF8Encoding($False)
            [System.IO.File]::WriteAllText((Resolve-Path $clPath), $clContent, $utf8NoBom)
            Write-Host "   [OK] Dicatat entri baru di CHANGELOG.md" -ForegroundColor Green
        }
    }

    # 3. Git commit & tag
    if (Test-Path (Join-Path $local ".git")) {
        git -C $local add package.json CHANGELOG.md
        git -C $local commit -m "chore(release): $newTag - $Msg"
        $tagMsg = "Release $($newTag): $Msg"
        git -C $local tag -a $newTag -m $tagMsg
        Write-Host "   [OK] Dibuat Git commit dan tag $newTag" -ForegroundColor Green

        if ($DoPush) {
            Write-Host "   [PUSH] Mendorong commit dan tags ke origin ($($p.Branch))..." -ForegroundColor Cyan
            git -C $local push origin $p.Branch --tags
        }
    }
}

# --- Router Eksekusi ---
switch ($Action.ToLower()) {
    "status" {
        Show-Status
    }
    "sync" {
        Sync-FromVPS
    }
    "tag-baseline" {
        Tag-Baseline
    }
    "bump" {
        $targets = @()
        if ($Target -eq "all") {
            $targets = @("web", "score", "admin", "api", "socket", "wabot")
        } elseif ($Projects.Contains($Target.ToLower())) {
            $targets = @($Target.ToLower())
        } else {
            Write-Host "[ERROR] Target '$Target' tidak dikenal! Pilihan: web, score, admin, api, socket, wabot, all" -ForegroundColor Red
            exit 1
        }

        foreach ($t in $targets) {
            Bump-Project -ProjectKey $t -Type $BumpType -Msg $Message -DoPush $Push.IsPresent
        }
        Show-Status
    }
}
