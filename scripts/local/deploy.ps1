<#
.SYNOPSIS
    Script Deploy Otomatis Sangsakala Monorepo (Lokal -> GitHub -> VPS)
.DESCRIPTION
    Monorepo single-repo deploy: bump versi di apps/<target>/package.json, commit & push git,
    lalu SSH ke VPS untuk git pull di /home/sangsakala/sangsakala, bun install, turbo build,
    & pm2 restart. Mengirimkan laporan deploy ke WhatsApp Group DEPLOY NOTIFICATION.

.ATURAN & STANDAR DEPLOYMENT NOTIFICATION:
    1. TARGET WAG: 120363432450781594@g.us (WAG DEPLOY NOTIFICATION)
    2. LARANGAN KERAS EMOJI: Pesan notifikasi DILARANG menggunakan emotikon/emoji apapun (0 emoji).
    3. GAYA FORMAT: Blok tebal (*), code (``), italic (_), dan quote (>).
    4. WAJIB DINAMIS: Setiap pemanggilan WAJIB menyertakan -Verification berisi hasil uji coba riil.
    5. LINK TESTING: Frontend wajib menyertakan Live URL & Direct Testing Link.

.PARAMETER Target
    Target app yang akan dideploy: auto | web | api | viewer | admin | finance | socket | wabot | all | status
.PARAMETER Message
    Pesan commit git (default: 'chore: auto-deploy from local')
.PARAMETER Verification
    Laporan dinamis verifikasi & uji coba yang telah dilakukan (build, curl, visual test, dll).
.PARAMETER Details
    Ringkasan teknis tambahan mengenai perubahan kode atau arsitektur jika ada.
.PARAMETER Bump
    Tipe kenaikan versi SemVer: patch | minor | major
.PARAMETER SkipPush
    Lewati git push (hanya bump & commit lokal)
.PARAMETER SkipNotify
    Lewati notifikasi WhatsApp

.EXAMPLE
    .\deploy.ps1                     # Auto-detect app yang ada perubahan
    .\deploy.ps1 status              # Cek status PM2 di VPS
    .\deploy.ps1 api "fix: bug" -Bump patch -Verification "HTTP 200 OK di /health"
    .\deploy.ps1 web "feat: halaman baru" -Bump minor -Verification "Build lolos; visual OK"
    .\deploy.ps1 all "release" -Bump patch -Verification "Semua service online"
#>

param(
    [Parameter(Position = 0)]
    [string]$Target = "auto",

    [Parameter(Position = 1)]
    [string]$Message = "chore: auto-deploy from local",

    [Parameter(Position = 2)]
    [string]$Verification = "",

    [string]$Details = "",

    [ValidateSet("", "patch", "minor", "major")]
    [string]$Bump = "",

    [switch]$SkipPush,
    [switch]$SkipNotify
)

# ============================================================
# KONFIGURASI DINAMIS
# ============================================================

# Root monorepo = 2 level di atas scripts/local/
$MONOREPO_ROOT = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path

# SSH Key: cari secara berurutan dari lokasi yang masuk akal
function Find-SshKey {
    $candidates = @(
        # 1. File .env.deploy di root monorepo (prioritas tertinggi)
        (Join-Path $MONOREPO_ROOT ".env.deploy"),
        # 2. Relatif dari monorepo root (sangsakala.pem di root)
        (Join-Path $MONOREPO_ROOT "sangsakala.pem"),
        # 3. Sibling folder monorepo (satu level di atas root)
        (Join-Path (Split-Path $MONOREPO_ROOT) "sangsakala.pem"),
        # 4. Lokasi lama (backward compat)
        "D:\Baelz\Unduhan\Fespati Stuff\Sangsakala\sangsakala.pem",
        # 5. SSH default user
        (Join-Path $HOME ".ssh\sangsakala.pem"),
        (Join-Path $HOME ".ssh\id_rsa")
    )

    # Jika ada .env.deploy, baca SSH_KEY dari sana
    $envFile = Join-Path $MONOREPO_ROOT ".env.deploy"
    if (Test-Path $envFile) {
        $envContent = Get-Content $envFile -Raw
        if ($envContent -match '(?m)^SSH_KEY\s*=\s*(.+)$') {
            $keyFromEnv = $Matches[1].Trim().Trim('"').Trim("'")
            if (Test-Path $keyFromEnv) { return $keyFromEnv }
        }
    }

    foreach ($path in $candidates[1..($candidates.Count - 1)]) {
        if (Test-Path $path) { return $path }
    }
    return $null
}

$SSH_KEY  = Find-SshKey
$VPS_USER = "sangsakala"
$VPS_HOST = "103.175.220.11"
$VPS_MONOREPO_PATH = "/home/sangsakala/sangsakala"

# Baca override dari .env.deploy jika ada
$envFile = Join-Path $MONOREPO_ROOT ".env.deploy"
if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        if ($_ -match '^\s*([^#][^=]+?)\s*=\s*(.+?)\s*$') {
            $key = $Matches[1].Trim()
            $val = $Matches[2].Trim().Trim('"').Trim("'")
            switch ($key) {
                "VPS_USER"            { $VPS_USER = $val }
                "VPS_HOST"            { $VPS_HOST = $val }
                "VPS_MONOREPO_PATH"   { $VPS_MONOREPO_PATH = $val }
            }
        }
    }
}

# ============================================================
# DEFINISI APP MONOREPO
# ============================================================

$Apps = [ordered]@{
    "web" = @{
        Name       = "@sangsakala/web"
        AppDir     = "apps/web"
        Pm2Name    = "sangsakala-web"
        BuildCmd   = "bun run turbo run build --filter=@sangsakala/web"
        IsFrontend = $true
        LiveUrl    = "https://sangsakala.com"
        TestUrl    = "https://sangsakala.com/events"
        Port       = 3003
    }
    "viewer" = @{
        Name       = "@sangsakala/viewer"
        AppDir     = "apps/viewer"
        Pm2Name    = "score-viewer"
        BuildCmd   = "bun run turbo run build --filter=@sangsakala/viewer"
        IsFrontend = $true
        LiveUrl    = "https://score.sangsakala.com"
        TestUrl    = "https://score.sangsakala.com"
        Port       = 3005
    }
    "admin" = @{
        Name       = "@sangsakala/admin"
        AppDir     = "apps/admin"
        Pm2Name    = "sangsakala-admin"
        BuildCmd   = "bun run turbo run build --filter=@sangsakala/admin"
        IsFrontend = $true
        LiveUrl    = "https://admin.sangsakala.com"
        TestUrl    = "https://admin.sangsakala.com"
        Port       = 4001
    }
    "api" = @{
        Name       = "@sangsakala/api"
        AppDir     = "apps/api"
        Pm2Name    = "sangsakala-api"
        BuildCmd   = "bun run turbo run build --filter=@sangsakala/api"
        IsFrontend = $false
        LiveUrl    = "https://api.sangsakala.com"
        TestUrl    = "https://api.sangsakala.com/health"
        Port       = 4000
    }
    "socket" = @{
        Name       = "@sangsakala/socket"
        AppDir     = "apps/socket"
        Pm2Name    = "sangsakala-socket"
        BuildCmd   = "bun run turbo run build --filter=@sangsakala/socket"
        IsFrontend = $false
        LiveUrl    = "wss://api.sangsakala.com"
        TestUrl    = "https://api.sangsakala.com/health"
        Port       = 3002
    }
    "finance" = @{
        Name       = "@sangsakala/finance"
        AppDir     = "apps/finance"
        Pm2Name    = "sangsakala-finance"
        BuildCmd   = "bun run turbo run build --filter=@sangsakala/finance"
        IsFrontend = $true
        LiveUrl    = "https://finance.sangsakala.com"
        TestUrl    = "https://finance.sangsakala.com"
        Port       = 4002
    }
    "wabot" = @{
        Name       = "@sangsakala/wabot"
        AppDir     = "apps/wabot"
        Pm2Name    = "sangsakala-wabot"
        BuildCmd   = "bun run turbo run build --filter=@sangsakala/wabot"
        IsFrontend = $false
        LiveUrl    = "http://localhost:3000"
        TestUrl    = "http://localhost:3000/health"
        Port       = 3000
    }
}

# ============================================================
# HELPER FUNCTIONS
# ============================================================

function Write-Header {
    param([string]$Text)
    Write-Host ""
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "  $Text" -ForegroundColor Cyan
    Write-Host "============================================================" -ForegroundColor Cyan
}

function Write-Step {
    param([string]$Step, [string]$Text)
    Write-Host "[Step $Step] $Text" -ForegroundColor Yellow
}

function Write-OK {
    param([string]$Text)
    Write-Host "[OK] $Text" -ForegroundColor Green
}

function Write-Fail {
    param([string]$Text)
    Write-Host "[FAIL] $Text" -ForegroundColor Red
}

function Get-AppVersion {
    param([string]$AppDir)
    $pkgPath = Join-Path $MONOREPO_ROOT "$AppDir\package.json"
    if (-not (Test-Path $pkgPath)) { return $null }
    $pkg = Get-Content $pkgPath -Raw | ConvertFrom-Json
    return $pkg.version
}

function Set-AppVersion {
    param([string]$AppDir, [string]$NewVersion)
    $pkgPath = Join-Path $MONOREPO_ROOT "$AppDir\package.json"
    $content  = Get-Content $pkgPath -Raw
    $updated  = $content -replace '"version"\s*:\s*"[^"]*"', """version"": ""$NewVersion"""
    Set-Content -Path $pkgPath -Value $updated -NoNewline
}

function Get-BumpedVersion {
    param([string]$Current, [string]$BumpType)
    $parts = $Current -split '\.'
    $major = [int]$parts[0]
    $minor = [int]$parts[1]
    $patch = [int]$parts[2]
    switch ($BumpType) {
        "major" { return "$($major+1).0.0" }
        "minor" { return "$major.$($minor+1).0" }
        "patch" { return "$major.$minor.$($patch+1)" }
    }
    return $Current
}

function Invoke-Ssh {
    param([string]$Command)
    if (-not $SSH_KEY) {
        Write-Fail "SSH key tidak ditemukan. Tambahkan sangsakala.pem atau set SSH_KEY di .env.deploy"
        return $false
    }
    ssh -i $SSH_KEY -o StrictHostKeyChecking=no "${VPS_USER}@${VPS_HOST}" $Command
    return ($LASTEXITCODE -eq 0)
}

function Send-WhatsAppNotification {
    param(
        [string]$AppName,
        [string]$Version,
        [string]$CommitMsg,
        [string]$VerificationText,
        [string]$DetailsText,
        [hashtable]$AppMeta
    )

    $timestamp = Get-Date -Format "dd/MM/yyyy HH:mm:ss"
    $testLink  = if ($AppMeta.TestUrl) { $AppMeta.TestUrl } else { $AppMeta.LiveUrl }

    $lines = @(
        "*[DEPLOY NOTIFICATION] Sangsakala Monorepo*",
        "",
        "*App*: ``$AppName``",
        "*Versi*: ``$Version``",
        "*Waktu*: $timestamp WIB",
        "*Commit*: $CommitMsg",
        ""
    )

    if ($VerificationText) {
        $lines += "> *Verifikasi & Uji Coba*"
        $lines += "> $VerificationText"
        $lines += ""
    }

    if ($DetailsText) {
        $lines += "> *Detail Teknis*"
        $lines += "> $DetailsText"
        $lines += ""
    }

    if ($AppMeta.IsFrontend) {
        $lines += "*Live*: $($AppMeta.LiveUrl)"
        $lines += "*Test*: $testLink"
        $lines += ""
    }

    $lines += "_Dikirim otomatis via deploy.ps1 | Sangsakala Monorepo_"

    $msgBody = $lines -join "`n"

    # Kirim via wabot API lokal (port 3000)
    $payload = @{
        chatId  = "120363432450781594@g.us"
        message = $msgBody
    } | ConvertTo-Json -Depth 3

    try {
        $response = Invoke-RestMethod -Uri "http://localhost:3000/send-message" `
            -Method POST `
            -ContentType "application/json" `
            -Body $payload `
            -TimeoutSec 10
        Write-OK "Notifikasi WhatsApp terkirim"
    } catch {
        Write-Host "[WARN] Notifikasi WhatsApp gagal (wabot offline?): $_" -ForegroundColor DarkYellow
    }
}

# ============================================================
# MAIN LOGIC
# ============================================================

Write-Header "Sangsakala Monorepo Deploy"
Write-Host "Root  : $MONOREPO_ROOT" -ForegroundColor DarkGray
Write-Host "Target: $Target" -ForegroundColor DarkGray
if ($SSH_KEY) {
    Write-Host "SSHKey: $SSH_KEY" -ForegroundColor DarkGray
} else {
    Write-Host "SSHKey: [TIDAK DITEMUKAN — VPS deploy akan gagal]" -ForegroundColor DarkRed
}

# --- STATUS ONLY ---
if ($Target -eq "status") {
    Write-Step "1" "Cek status PM2 di VPS..."
    Invoke-Ssh "pm2 list"
    exit 0
}

# --- Tentukan daftar app yang akan dideploy ---
$targetApps = @()
if ($Target -eq "auto") {
    # Detect perubahan git di apps/*
    Push-Location $MONOREPO_ROOT
    $changedFiles = git diff --name-only HEAD 2>$null
    $changedFiles += git diff --cached --name-only 2>$null
    Pop-Location
    foreach ($app in $Apps.Keys) {
        $appDir = $Apps[$app].AppDir
        if ($changedFiles | Where-Object { $_ -like "$appDir/*" }) {
            $targetApps += $app
        }
    }
    if ($targetApps.Count -eq 0) {
        Write-Host "[INFO] Tidak ada perubahan terdeteksi di apps/*. Gunakan target eksplisit." -ForegroundColor DarkYellow
        exit 0
    }
    Write-Host "[INFO] Auto-detected: $($targetApps -join ', ')" -ForegroundColor DarkGray
} elseif ($Target -eq "all") {
    $targetApps = @($Apps.Keys)
} elseif ($Apps.ContainsKey($Target)) {
    $targetApps = @($Target)
} else {
    Write-Fail "Target '$Target' tidak dikenal. Pilih: auto | all | $($Apps.Keys -join ' | ')"
    exit 1
}

# --- PER APP: Bump Versi, Changelog, Commit, Tag ---
$deployedApps = @()

foreach ($appKey in $targetApps) {
    $app     = $Apps[$appKey]
    $appDir  = $app.AppDir
    $appName = $app.Name

    Write-Header "Deploy: $appName"

    # Step 1: Bump versi
    $currentVersion = Get-AppVersion -AppDir $appDir
    $newVersion     = $currentVersion

    if ($Bump -and $currentVersion) {
        $newVersion = Get-BumpedVersion -Current $currentVersion -BumpType $Bump
        Write-Step "1" "Bump versi $appKey: $currentVersion -> $newVersion ($Bump)"
        Set-AppVersion -AppDir $appDir -NewVersion $newVersion

        # Update CHANGELOG.md di dalam app
        $changelogPath = Join-Path $MONOREPO_ROOT "$appDir\CHANGELOG.md"
        $dateStr       = Get-Date -Format "yyyy-MM-dd"
        $entry         = "## [$newVersion] - $dateStr`n`n### Changed`n- $Message`n`n"
        if (Test-Path $changelogPath) {
            $existing = Get-Content $changelogPath -Raw
            Set-Content -Path $changelogPath -Value ($entry + $existing) -NoNewline
        } else {
            Set-Content -Path $changelogPath -Value "# Changelog`n`n$entry" -NoNewline
        }
        Write-OK "CHANGELOG.md diperbarui"
    } elseif (-not $currentVersion) {
        Write-Host "[WARN] $appDir/package.json tidak ditemukan, skip bump versi" -ForegroundColor DarkYellow
    } else {
        Write-Host "[INFO] Tidak ada -Bump, versi tetap: $currentVersion" -ForegroundColor DarkGray
        $newVersion = $currentVersion
    }

    $deployedApps += @{ Key = $appKey; App = $app; Version = $newVersion }
}

# Step 2: Git commit & tag (satu commit untuk semua app yang dideploy)
Write-Step "2" "Git add & commit..."
Push-Location $MONOREPO_ROOT

git add .
if ($LASTEXITCODE -ne 0) { Write-Fail "git add gagal"; exit 1 }

$commitMsg = $Message
git commit -m $commitMsg 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "[INFO] Tidak ada perubahan untuk di-commit (mungkin sudah up-to-date)" -ForegroundColor DarkGray
}

# Git scoped tags per app
foreach ($entry in $deployedApps) {
    if ($Bump -and $entry.Version) {
        $tagName = "$($entry.Key)@$($entry.Version)"
        git tag $tagName 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-OK "Tagged: $tagName"
        } else {
            Write-Host "[WARN] Tag $tagName sudah ada atau gagal" -ForegroundColor DarkYellow
        }
    }
}

# Step 3: Push ke GitHub
if (-not $SkipPush) {
    Write-Step "3" "Push ke GitHub..."
    git push origin main 2>&1
    if ($LASTEXITCODE -ne 0) { Write-Fail "git push gagal"; Pop-Location; exit 1 }

    if ($Bump) {
        git push origin --tags 2>&1
        Write-OK "Tags pushed"
    }
    Write-OK "Push ke GitHub berhasil"
} else {
    Write-Host "[INFO] SkipPush aktif, tidak push ke GitHub" -ForegroundColor DarkGray
}

Pop-Location

# Step 4: VPS Deploy per app
if (-not $SkipPush) {
    foreach ($entry in $deployedApps) {
        $app     = $entry.App
        $appKey  = $entry.Key
        $version = $entry.Version

        Write-Step "4" "VPS deploy: $appKey..."

        if (-not $SSH_KEY) {
            Write-Fail "SSH key tidak ditemukan, skip VPS deploy"
            continue
        }

        $vpsCmd = @"
cd $VPS_MONOREPO_PATH && \
git pull origin main && \
git fetch --tags && \
bun install --frozen-lockfile && \
$($app.BuildCmd) && \
pm2 restart $($app.Pm2Name) --update-env
"@
        $vpsCmd = $vpsCmd -replace "`n", " "
        $success = Invoke-Ssh -Command $vpsCmd
        if ($success) {
            Write-OK "VPS deploy $appKey selesai"
        } else {
            Write-Fail "VPS deploy $appKey gagal"
        }

        # Step 5: Notifikasi WhatsApp
        if (-not $SkipNotify) {
            Send-WhatsAppNotification `
                -AppName  $app.Name `
                -Version  $version `
                -CommitMsg $Message `
                -VerificationText $Verification `
                -DetailsText $Details `
                -AppMeta  $app
        }
    }
} else {
    Write-Host "[INFO] SkipPush aktif, skip VPS deploy & notifikasi" -ForegroundColor DarkGray
}

Write-Header "Deploy Selesai"
foreach ($entry in $deployedApps) {
    Write-Host "  $($entry.Key) => v$($entry.Version)" -ForegroundColor Green
}
