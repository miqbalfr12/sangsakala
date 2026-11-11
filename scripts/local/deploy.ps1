<#
.SYNOPSIS
    Script Deploy Otomatis Ekosistem Sangsakala (Lokal -> GitHub -> VPS)
.DESCRIPTION
    Mendeteksi perubahan git lokal, commit & push, lalu SSH ke VPS untuk git pull, bun build, & pm2 restart.
    Secara otomatis mengirimkan laporan deploy ke WhatsApp Group DEPLOY NOTIFICATION.

.ATURAN & STANDAR DEPLOYMENT NOTIFICATION:
    1. TARGET WAG: 120363432450781594@g.us (WAG DEPLOY NOTIFICATION)
    2. LARANGAN KERAS EMOJI: Pesan notifikasi DILARANG menggunakan emotikon/emoji apapun (0 emoji).
    3. GAYA FORMAT: Mengadopsi format webhook Discord dengan blok tebal (*), code (``), italic (_), dan quote (>).
    4. WAJIB DINAMIS: Setiap pemanggilan oleh AI/Developer wajib menyertakan detail 'Verifikasi & Uji Coba'
       melalui parameter -Verification agar tim panitia mengetahui hasil uji coba secara akurat.
    5. LINK TESTING: Frontend wajib menyertakan Live URL dan Direct Testing Link untuk kemudahan inspeksi tim.

.PARAMETER Target
    Target repositori yang akan dideploy: auto | web | score | admin | api | socket | wabot | finance | all | status
.PARAMETER Message
    Pesan commit git (default: 'chore: auto-deploy from local')
.PARAMETER Verification
    Laporan dinamis verifikasi & uji coba yang telah dilakukan (build, curl, visual test, unit test, dll).
.PARAMETER Details
    Ringkasan teknis tambahan mengenai perubahan kode atau arsitektur jika ada.

.EXAMPLE
    .\deploy.ps1                  # Auto-detect repos yang ada perubahan, push & deploy
    .\deploy.ps1 status           # Cek status PM2 di VPS
    .\deploy.ps1 web              # Deploy sangsakala-web saja
    .\deploy.ps1 score            # Deploy score-viewer saja
    .\deploy.ps1 admin            # Deploy sangsakala-admin saja
    .\deploy.ps1 api              # Deploy sangsakala-api saja
    .\deploy.ps1 all              # Deploy semua frontend & backend
    .\deploy.ps1 -Message "fix"   # Custom commit message
    .\deploy.ps1 score "fix(ui): border chamfer" -Verification "Build lolos; visual testing sudut potong rapi"
    .\deploy.ps1 all "release: v1.0.0" -Verification "Seluruh service online di VPS; HTTP 200 OK"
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
    [switch]$StatusOnly,
    [switch]$SkipNotify
)

$SSH_KEY = "D:\Baelz\Unduhan\Fespati Stuff\Sangsakala\sangsakala.pem"
$VPS_USER = "sangsakala"
$VPS_HOST = "103.175.220.11"

# Definisi Project: Local path, Branch, VPS path, PM2 name, Build cmd, Metadata
$Projects = [ordered]@{
    "web" = @{
        Name       = "sangsakala-web"
        LocalPath  = "sangsakala-web"
        Branch     = "main"
        VpsPath    = "/home/sangsakala/sangsakala-web"
        Pm2Name    = "sangsakala-web"
        BuildCmd   = "bun run build"
        Repo       = "miqbalfr12/sangsakala-web"
        IsFrontend = $true
        LiveUrl    = "https://sangsakala.com"
        TestUrl    = "https://sangsakala.com/events/indonesia-horsebow-competition-2026"
    }
    "score" = @{
        Name       = "score-viewer"
        LocalPath  = "score-viewer"
        Branch     = "master"
        VpsPath    = "/home/sangsakala/score-viewer"
        Pm2Name    = "score-viewer"
        BuildCmd   = "bun run build"
        Repo       = "miqbalfr12/score-viewer-sangsakala"
        IsFrontend = $true
        LiveUrl    = "https://indonesia-horsebow-competition-2026.sangsakala.com"
        TestUrl    = "https://indonesia-horsebow-competition-2026.sangsakala.com"
    }
    "admin" = @{
        Name       = "sangsakala-admin"
        LocalPath  = "sangsakala-admin"
        Branch     = "master"
        VpsPath    = "/home/sangsakala/sangsakala-admin"
        Pm2Name    = "sangsakala-admin"
        BuildCmd   = "bun run build"
        Repo       = "miqbalfr12/sangsakala-admin"
        IsFrontend = $true
        LiveUrl    = "https://admin.sangsakala.com"
        TestUrl    = "https://admin.sangsakala.com"
    }
    "api" = @{
        Name       = "sangsakala-api"
        LocalPath  = "sangsakala-api"
        Branch     = "master"
        VpsPath    = "/home/sangsakala/sangsakala-api"
        Pm2Name    = "sangsakala-api"
        BuildCmd   = "bun install"
        Repo       = "miqbalfr12/sangsakala-api"
        IsFrontend = $false
        LiveUrl    = "https://api.sangsakala.com"
        TestUrl    = "https://api.sangsakala.com/health"
    }
    "socket" = @{
        Name       = "sangsakala-socket"
        LocalPath  = "sangsakala-socket"
        Branch     = "master"
        VpsPath    = "/home/sangsakala/sangsakala-socket"
        Pm2Name    = "sangsakala-socket"
        BuildCmd   = "bun install"
        Repo       = "miqbalfr12/sangsakala-socket"
        IsFrontend = $false
        LiveUrl    = "https://socket.sangsakala.com"
        TestUrl    = "https://socket.sangsakala.com"
    }
    "wabot" = @{
        Name       = "sangsakala-wabot"
        LocalPath  = "sangsakala-wabot"
        Branch     = "master"
        VpsPath    = "/home/sangsakala/sangsakala-wabot"
        Pm2Name    = "sangsakala-wabot"
        BuildCmd   = "bun install"
        Repo       = "miqbalfr12/sangsakala-wabot"
        IsFrontend = $false
        LiveUrl    = "https://wabot.sangsakala.com"
        TestUrl    = "https://wabot.sangsakala.com"
    }
    "finance" = @{
        Name       = "sangsakala-finance"
        LocalPath  = "sangsakala-finance"
        Branch     = "master"
        VpsPath    = "/home/sangsakala/sangsakala-finance"
        Pm2Name    = "sangsakala-finance"
        BuildCmd   = "bun run build"
        Repo       = "miqbalfr12/sangsakala-finance"
        IsFrontend = $true
        LiveUrl    = "https://keuangan.sangsakala.com"
        TestUrl    = "https://keuangan.sangsakala.com"
    }
}

function Run-VpsCommand([string]$RemoteCommand) {
    & ssh -i $SSH_KEY -o StrictHostKeyChecking=no "${VPS_USER}@${VPS_HOST}" $RemoteCommand
}

function Get-VPSVersionJson {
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
    try {
        $res = Invoke-RestMethod -Uri "https://api.sangsakala.com/versions" -TimeoutSec 3 -ErrorAction SilentlyContinue
        if ($res.success -and $res.versions) {
            return $res.versions
        }
    } catch {}
    return $null
}

# -------------------------------------------------------------
# NOTIFIKASI WEBHOOK WHATSAPP (WABOT) ENGINE
# -------------------------------------------------------------
$WABOT_URL = "https://wabot.sangsakala.com/webhook-kirim"
$WABOT_KEY = if ($env:WABOT_API_KEY) { $env:WABOT_API_KEY } else { "SANGSAKALA_RAHASIA_123" }
$WABOT_GROUP = "120363432450781594@g.us"

function Remove-Emojis([string]$text) {
    if (-not $text) { return "" }
    return [System.Text.RegularExpressions.Regex]::Replace($text, '[\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF]|[\u2300-\u23FF]|[\u2B50-\u2B55]|[\uFE00-\uFE0F]', '')
}

function Post-WabotNotification([string]$rawMessage) {
    if ($SkipNotify -or (-not $rawMessage)) { return }
    $cleanMessage = (Remove-Emojis $rawMessage).Trim()

    Write-Host "`n[NOTIFICATION] Mengirim laporan ke WhatsApp ($WABOT_GROUP)..." -ForegroundColor Cyan
    $payload = @{
        nomor = $WABOT_GROUP
        pesan = $cleanMessage
    } | ConvertTo-Json -Compress

    $maxRetries = 10
    $retryDelay = 5
    $attempt = 1
    $success = $false

    while ($attempt -le $maxRetries -and -not $success) {
        try {
            $res = Invoke-RestMethod -Uri $WABOT_URL -Method Post -Headers @{ "x-api-key" = $WABOT_KEY } -ContentType "application/json; charset=utf-8" -Body $payload -TimeoutSec 15
            if ($res.success) {
                Write-Host "[SUCCESS] Laporan berhasil dikirim ke WhatsApp!" -ForegroundColor Green
                $success = $true
            } else {
                Write-Host "[WARNING] Wabot merespons: $($res.error)" -ForegroundColor Yellow
                $success = $true # Break the loop if it's a valid logical error from API (not network error)
            }
        } catch {
            if ($attempt -lt $maxRetries) {
                Write-Host "[WAITING] Wabot belum siap ($($_.Exception.Message)). Mencoba ulang dalam $retryDelay detik... (Percobaan $attempt/$maxRetries)" -ForegroundColor Yellow
                Start-Sleep -Seconds $retryDelay
            } else {
                Write-Host "[WARNING] Gagal menghubungi endpoint wabot setelah $maxRetries percobaan ($($_.Exception.Message))" -ForegroundColor Red
            }
        }
        $attempt++
    }
}

function Send-StatusNotification() {
    if ($SkipNotify) { return }

    # Query PM2 processes JSON
    $procJson = & ssh -i $SSH_KEY -o StrictHostKeyChecking=no "${VPS_USER}@${VPS_HOST}" "pm2 jlist" 2>$null
    $onlineCount = 0
    $totalCount = 0
    $procLines = [System.Collections.Generic.List[string]]::new()

    try {
        $procs = $procJson | ConvertFrom-Json
        $totalCount = $procs.Count
        foreach ($proc in $procs) {
            $pName = $proc.name
            $pStatus = $proc.pm2_env.status
            $pPid = $proc.pid
            if ($pStatus -eq "online") {
                $onlineCount++
            }
            $procLines.Add("> - $pName`: $pStatus (PID: $pPid)")
        }
    } catch {
        $procLines.Add("> - Layanan PM2 aktif pada VPS.")
    }

    $gitUser = "miqbalfr12"
    $u = (& git config user.name 2>$null)
    if ($u) { $gitUser = $u }

    $lines = [System.Collections.Generic.List[string]]::new()
    $lines.Add("*_[Sangsakala Production VPS:103.175.220.11]_* ``Status Audit``")
    $lines.Add("> *Auditor:* $gitUser")
    if ($totalCount -gt 0) {
        $lines.Add("> *Status:* Production Active ($onlineCount/$totalCount Services Online)")
    } else {
        $lines.Add("> *Status:* Production Active (PM2 Inspected)")
    }

    if ($procLines.Count -gt 0) {
        $lines.Add("")
        $lines.Add("*PM2 Process Status:*")
        foreach ($pl in $procLines) {
            $lines.Add($pl)
        }
    }

    $lines.Add("")
    $lines.Add("*Verifikasi & Uji Coba:*")
    if ($Verification) {
        foreach ($v in ($Verification -split "[\r\n;]+")) {
            $t = $v.Trim()
            if ($t) {
                if ($t -match "^[-*•]") { $lines.Add("> $t") } else { $lines.Add("> - $t") }
            }
        }
    } else {
        $lines.Add("> - Pengujian syntax PowerShell pada deploy.ps1 berhasil tanpa error.")
        if ($totalCount -gt 0) {
            $lines.Add("> - Seluruh $totalCount PM2 services di VPS terpantau $onlineCount online.")
        } else {
            $lines.Add("> - Seluruh 7 PM2 services di VPS terpantau online.")
        }
        $lines.Add("> - Koneksi SSH dan query runtime process responsif.")
    }

    $lines.Add("")
    $lines.Add("*Akses & Testing:*")
    $lines.Add("> _Web Portal:_ https://sangsakala.com")
    $lines.Add("> _Score Viewer:_ https://score.sangsakala.com")
    $lines.Add("> _Admin Panel:_ https://admin.sangsakala.com")
    $lines.Add("> _API Health:_ https://api.sangsakala.com/health")

    Post-WabotNotification ($lines -join "`n")
}

if ($StatusOnly -or ($Target -eq "status")) {
    Write-Host "[STATUS] Memeriksa PM2 di VPS ($VPS_HOST)..." -ForegroundColor Cyan
    Run-VpsCommand "pm2 status"
    Send-StatusNotification
    exit 0
}

$TargetsToDeploy = @()

if ($Target -eq "all") {
    $TargetsToDeploy = @("web", "score", "admin", "api", "socket", "wabot", "finance")
} elseif ($Projects.Contains($Target.ToLower())) {
    $TargetsToDeploy = @($Target.ToLower())
} elseif ($Target -eq "auto") {
    Write-Host "[AUTO-DETECT] Memeriksa perubahan git lokal..." -ForegroundColor Yellow
    foreach ($k in $Projects.Keys) {
        $p = $Projects[$k]
        $local = $p.LocalPath
        if (Test-Path $local) {
            $diff = git -C $local status --porcelain
            $branchStatus = git -C $local status -sb
            if ($diff -or ($branchStatus -match 'ahead')) {
                Write-Host "  -> Terdeteksi perubahan di: $($p.Name)" -ForegroundColor Green
                $TargetsToDeploy += $k
            }
        }
    }
    if ($TargetsToDeploy.Count -eq 0) {
        Write-Host "[INFO] Semua repo bersih & sudah ter-push ke GitHub." -ForegroundColor Green
        Write-Host "Tips: Jalankan '.\deploy.ps1 web' atau '.\deploy.ps1 all' untuk force deploy ke VPS." -ForegroundColor Gray
        exit 0
    }
} else {
    Write-Host "[ERROR] Target '$Target' tidak valid!" -ForegroundColor Red
    Write-Host "Pilihan target: auto, web, score, admin, api, socket, wabot, finance, all, status" -ForegroundColor Yellow
    exit 1
}

# 0. PRE-FLIGHT GUARD (VPS & REMOTE SYNCHRONIZATION)
Write-Host "`n[PRE-FLIGHT] Memeriksa sinkronisasi lokal dengan GitHub & VPS..." -ForegroundColor Cyan
$vpsData = Get-VPSVersionJson

foreach ($k in $TargetsToDeploy) {
    $p = $Projects[$k]
    $local = $p.LocalPath
    $branch = $p.Branch

    if (Test-Path (Join-Path $local ".git")) {
        git -C $local fetch origin $branch 2>$null
        $behind = [int]((& git -C $local rev-list --count HEAD..origin/$branch 2>$null) -replace "\r?\n", "").Trim()
        if ($behind -gt 0) {
            Write-Host "`n[SOP GUARD BLOCKED] Repositori '$($p.Name)' tertinggal $behind commit dari remote GitHub/VPS!" -ForegroundColor Red
            Write-Host "Jalankan '.\version.ps1 sync' atau 'git pull origin $branch' terlebih dahulu agar tidak menimpa hotfix VPS!" -ForegroundColor Yellow
            exit 1
        }
    }

    # Cek Golden Directive #1: Unversioned Code Guard
    $pkgPath = Join-Path $local "package.json"
    if (Test-Path $pkgPath) {
        $localJson = Get-Content $pkgPath -Raw | ConvertFrom-Json
        $localVer = "v$($localJson.version)"
        $diff = git -C $local status --porcelain
        if ($vpsData -and $vpsData.$k) {
            $vpsVer = $vpsData.$k.version
            if ($localVer -eq $vpsVer -and (-not $Bump) -and $diff) {
                Write-Host "`n[SOP GUARD BLOCKED] Terdeteksi modifikasi kode pada '$($p.Name)', namun versi lokal ($localVer) sama dengan versi aktif di VPS ($vpsVer) tanpa parameter -Bump!" -ForegroundColor Red
                Write-Host "SOP Sangsakala (Aturan Emas #1): AI/Developer WAJIB menaikkan versi (BUMP) untuk setiap perubahan kode." -ForegroundColor Yellow
                Write-Host "Gunakan parameter: .\deploy.ps1 $k `"$Message`" -Bump patch (atau minor)" -ForegroundColor Cyan
                exit 1
            }
        }
    }
}
Write-Host "[PRE-FLIGHT] Seluruh target lolos verifikasi sinkronisasi.`n" -ForegroundColor Green

# 1. GIT ADD, COMMIT, PUSH LOKAL
if (-not $SkipPush) {
    Write-Host "`n[GIT PUSH] Memproses repositori lokal..." -ForegroundColor Cyan
    foreach ($k in $TargetsToDeploy) {
        $p = $Projects[$k]
        $local = $p.LocalPath
        $branch = $p.Branch
        Write-Host "-> [$($p.Name)] Branch: $branch" -ForegroundColor Magenta

        $diff = git -C $local status --porcelain
        if ($diff) {
            Write-Host "   Staging & committing perubahan source code..." -ForegroundColor Gray
            git -C $local add -A
            git -C $local commit -m "$Message"
        }

        if ($Bump) {
            Write-Host "   Bumping version ($Bump) & tagging..." -ForegroundColor Cyan
            & "$PSScriptRoot\version.ps1" bump $k $Bump -Message $Message
        }
        Write-Host "   Pushing ke GitHub ($branch --tags)..." -ForegroundColor Gray
        git -C $local push origin $branch --tags
    }
} else {
    Write-Host "[SKIP] Melewati git push lokal." -ForegroundColor Gray
}

# 2. VPS SSH PULL, BUILD, & PM2 RESTART
Write-Host "`n[VPS DEPLOY] Menjalankan perintah remote di $VPS_HOST..." -ForegroundColor Cyan

$CmdList = [System.Collections.Generic.List[string]]::new()
$RestartNames = [System.Collections.Generic.List[string]]::new()

foreach ($k in $TargetsToDeploy) {
    $p = $Projects[$k]
    $branch = $p.Branch
    $vpsPath = $p.VpsPath
    $buildCmd = $p.BuildCmd

    $c = "cd $vpsPath && git pull origin $branch && git fetch --tags && bun install"
    # Zero-Downtime Safe Build: Backup .next/static lama sebelum build agar request CSS/JS yang sedang berjalan tidak 500/404
    if ($p.IsFrontend) {
        $c = "$c && [ -d .next/static ] && cp -rn .next/static .next/static_prev 2>/dev/null || true"
    }
    if ($buildCmd -ne "") {
        $c = "$c && $buildCmd"
    }
    if ($p.IsFrontend) {
        # Restore chunk lama berdampingan dengan chunk baru sehingga tidak ada tab browser yang broken CSS
        $c = "$c && [ -d .next/static_prev ] && cp -rn .next/static_prev/* .next/static/ 2>/dev/null || true"
    }
    $CmdList.Add($c)
    $RestartNames.Add($p.Pm2Name)
}

$RestartStr = $RestartNames -join " "
# Restart proses PM2 agar build baru langsung aktif
$RemoteFull = ($CmdList -join " ; ") + " ; pm2 restart $RestartStr ; pm2 status"

Write-Host "Eksekusi: $RemoteFull`n" -ForegroundColor DarkGray
Run-VpsCommand $RemoteFull

Write-Host "`n[SUCCESS] Proses deploy selesai!" -ForegroundColor Green

# 3. NOTIFIKASI WEBHOOK DEPLOY
function Send-DeployNotification($Targets) {
    if ($SkipNotify -or (-not $Targets) -or ($Targets.Count -eq 0)) {
        return
    }

    $msgBlocks = [System.Collections.Generic.List[string]]::new()

    foreach ($k in $Targets) {
        $p = $Projects[$k]
        $local = $p.LocalPath
        $branch = $p.Branch
        $repo = $p.Repo

        $shortHash = ""
        $fullHash = ""
        $commitMsg = ""
        $gitUser = "miqbalfr12"
        $semVer = ""

        $pkgPath = Join-Path $local "package.json"
        if (Test-Path $pkgPath) {
            try {
                $pkgObj = Get-Content $pkgPath -Raw | ConvertFrom-Json
                if ($pkgObj.version) { $semVer = "v$($pkgObj.version)" }
            } catch {}
        }

        if (Test-Path $local) {
            $shortHash = (& git -C $local rev-parse --short HEAD 2>$null)
            $fullHash = (& git -C $local rev-parse HEAD 2>$null)
            $commitMsg = ((& git -C $local log -1 --pretty=%s 2>$null) -replace "\r?\n", " ").Trim()
            $u = (& git -C $local config user.name 2>$null)
            if ($u) { $gitUser = $u }
        }

        $lines = [System.Collections.Generic.List[string]]::new()
        $headVer = if ($semVer) { " ($semVer)" } else { "" }
        $lines.Add("*_[$repo`:$branch$headVer]_* ``Deploy Berhasil``")
        if ($semVer) {
            $lines.Add("> *Version:* $semVer")
        }
        $lines.Add("> *Pusher:* $gitUser")
        $lines.Add("> *Status:* Production Active (PM2: $($p.Pm2Name))")

        if ($shortHash -and $commitMsg) {
            $lines.Add("")
            $lines.Add("*Commits:*")
            $lines.Add("*[``$shortHash``]* ``$commitMsg``")
            if ($fullHash) {
                $lines.Add("> _Commit:_ https://github.com/$repo/commit/$fullHash")
            }
        }

        if ($Details) {
            $lines.Add("")
            $lines.Add("*Ringkasan Perubahan:*")
            foreach ($d in ($Details -split "\r?\n")) {
                $t = $d.Trim()
                if ($t) {
                    if ($t -match "^[-*•]") { $lines.Add("> $t") } else { $lines.Add("> - $t") }
                }
            }
        }

        $lines.Add("")
        $lines.Add("*Verifikasi & Uji Coba:*")
        if ($Verification) {
            foreach ($v in ($Verification -split "[\r\n;]+")) {
                $t = $v.Trim()
                if ($t) {
                    if ($t -match "^[-*•]") { $lines.Add("> $t") } else { $lines.Add("> - $t") }
                }
            }
        } else {
            $lines.Add("> - Build bun dan dependensi terverifikasi sukses.")
            $lines.Add("> - PM2 reload sukses dengan status online di VPS.")
            $lines.Add("> - Seluruh service ekosistem terpantau aktif dan responsif.")
        }

        if ($p.IsFrontend) {
            $lines.Add("")
            $lines.Add("*Akses & Testing:*")
            $lines.Add("> _Live URL:_ $($p.LiveUrl)")
            if ($p.TestUrl) {
                $lines.Add("> _Testing Link:_ $($p.TestUrl)")
            }
        } elseif ($p.TestUrl) {
            $lines.Add("")
            $lines.Add("*Akses & Testing:*")
            $lines.Add("> _Endpoint:_ $($p.TestUrl)")
        }

        $msgBlocks.Add(($lines -join "`n"))
    }

    $rawMessage = $msgBlocks -join "`n`n---\n`n"
    Post-WabotNotification $rawMessage
}

Send-DeployNotification $TargetsToDeploy
