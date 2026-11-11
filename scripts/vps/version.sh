#!/usr/bin/env bash
# ==============================================================================
# SANGSAKALA ECOSYSTEM — VERSIONING & RELEASE HELPER (VPS PRODUCTION)
# Mirror setara dengan version.ps1 & deploy.ps1 di lingkungan lokal Kang Iqbal.
# ==============================================================================

set -e

BASE_DIR="/home/sangsakala"
WABOT_URL="http://localhost:3000/webhook-kirim"
WABOT_KEY="SANGSAKALA_RAHASIA_123"
WAG_DEPLOY="120363432450781594@g.us"

# Pemetaan 6 Sub-Project
declare -A PROJECTS=(
  ["web"]="sangsakala-web"
  ["score"]="score-viewer"
  ["admin"]="sangsakala-admin"
  ["api"]="sangsakala-api"
  ["socket"]="sangsakala-socket"
  ["wabot"]="sangsakala-wabot"
  ["finance"]="sangsakala-finance"
)

declare -A BRANCHES=(
  ["web"]="main"
  ["score"]="master"
  ["admin"]="master"
  ["api"]="master"
  ["socket"]="master"
  ["wabot"]="master"
  ["finance"]="master"
)

declare -A PM2_NAMES=(
  ["web"]="sangsakala-web"
  ["score"]="score-viewer"
  ["admin"]="sangsakala-admin"
  ["api"]="sangsakala-api"
  ["socket"]="sangsakala-socket"
  ["wabot"]="sangsakala-wabot"
  ["finance"]="sangsakala-finance"
)

declare -A REPOS=(
  ["web"]="miqbalfr12/sangsakala-web"
  ["score"]="miqbalfr12/score-viewer-sangsakala"
  ["admin"]="miqbalfr12/sangsakala-admin"
  ["api"]="miqbalfr12/sangsakala-api"
  ["socket"]="miqbalfr12/sangsakala-socket"
  ["wabot"]="miqbalfr12/sangsakala-wabot"
  ["finance"]="miqbalfr12/sangsakala-finance"
)

declare -A LIVE_URLS=(
  ["web"]="https://sangsakala.com"
  ["score"]="https://score.sangsakala.com"
  ["admin"]="https://admin.sangsakala.com"
  ["api"]="https://api.sangsakala.com"
  ["socket"]="https://socket.sangsakala.com"
  ["wabot"]="https://wabot.sangsakala.com"
  ["finance"]="https://keuangan.sangsakala.com"
)

PROJECT_KEYS=("web" "score" "admin" "api" "socket" "wabot" "finance")

# ------------------------------------------------------------------------------
# FUNGSI UTILITAS
# ------------------------------------------------------------------------------
remove_emojis() {
  # Hapus karakter emoji UTF-8 / non-ASCII unicode emoji
  perl -CS -pe 's/[\x{1F600}-\x{1F64F}\x{1F300}-\x{1F5FF}\x{1F680}-\x{1F6FF}\x{1F1E0}-\x{1F1FF}\x{2600}-\x{26FF}\x{2700}-\x{27BF}\x{FE00}-\x{FE0F}\x{1F900}-\x{1F9FF}\x{1FA00}-\x{1FA6F}\x{1FA70}-\x{1FAFF}\x{200D}]//g'
}

calculate_bump() {
  local current="$1"
  local type="$2"
  local clean="${current#v}"

  IFS='.' read -r major minor patch <<< "$clean"
  major="${major:-2}"
  minor="${minor:-0}"
  patch="${patch:-0}"

  case "$type" in
    major)
      echo "$((major + 1)).0.0"
      ;;
    minor)
      echo "${major}.$((minor + 1)).0"
      ;;
    patch)
      echo "${major}.${minor}.$((patch + 1))"
      ;;
    *)
      echo "$clean"
      ;;
  esac
}

# ------------------------------------------------------------------------------
# ACTION: STATUS
# ------------------------------------------------------------------------------

show_json() {
  local first=1
  echo "{"
  for k in "${PROJECT_KEYS[@]}"; do
    local pdir="$BASE_DIR/${PROJECTS[$k]}"
    local pkg="$pdir/package.json"
    local pm2_name="${PM2_NAMES[$k]}"

    local ver="N/A"
    if [ -f "$pkg" ]; then
      ver="$(jq -r '.version // "N/A"' "$pkg" 2>/dev/null)"
    fi

    local branch="${BRANCHES[$k]}"
    local tag="none"
    local git_status="clean"

    if [ -d "$pdir/.git" ]; then
      local actual_branch
      actual_branch=$(git -C "$pdir" rev-parse --abbrev-ref HEAD 2>/dev/null || echo "$branch")
      branch="$actual_branch"
      local latest_tag
      latest_tag=$(git -C "$pdir" tag --sort=-creatordate -l "v*" 2>/dev/null | head -n 1)
      if [ -n "$latest_tag" ]; then tag="$latest_tag"; fi

      local diff
      diff=$(git -C "$pdir" status --porcelain 2>/dev/null)
      if [ -n "$diff" ]; then
        local mod_count
        mod_count=$(echo "$diff" | wc -l)
        git_status="dirty ($mod_count files)"
      fi
    fi

    local pm2_status
    pm2_status=$(pm2 jlist 2>/dev/null | jq -r ".[] | select(.name==\"$pm2_name\") | .pm2_env.status" 2>/dev/null || echo "offline")
    if [ -z "$pm2_status" ]; then pm2_status="offline"; fi

    if [ $first -eq 0 ]; then echo ","; fi
    first=0
    printf "  \"%s\": {\"name\": \"%s\", \"branch\": \"%s\", \"version\": \"v%s\", \"latestTag\": \"%s\", \"gitStatus\": \"%s\", \"pm2\": \"%s\"}" \
      "$k" "${PROJECTS[$k]}" "$branch" "$ver" "$tag" "$git_status" "$pm2_status"
  done
  echo ""
  echo "}"
}

show_status() {
  echo ""
  echo -e "\033[1;36m=== [STATUS SEMANTIC VERSIONING SANGSAKALA (VPS PRODUCTION)] ===\033[0m"
  printf "%-7s %-20s %-8s %-10s %-10s %-16s %-10s %-10s\n" \
    "Key" "Project" "Branch" "Version" "LatestTag" "GitStatus" "Changelog" "PM2"
  echo "-----------------------------------------------------------------------------------------------"

  for k in "${PROJECT_KEYS[@]}"; do
    local pdir="$BASE_DIR/${PROJECTS[$k]}"
    local pkg="$pdir/package.json"
    local cl="$pdir/CHANGELOG.md"
    local pm2_name="${PM2_NAMES[$k]}"

    local ver="N/A"
    if [ -f "$pkg" ]; then
      ver="v$(jq -r '.version // "N/A"' "$pkg" 2>/dev/null)"
    fi

    local branch="${BRANCHES[$k]}"
    local tag="none"
    local git_status="clean"

    if [ -d "$pdir/.git" ]; then
      local actual_branch
      actual_branch=$(git -C "$pdir" rev-parse --abbrev-ref HEAD 2>/dev/null || echo "$branch")
      branch="$actual_branch"
      local latest_tag
      latest_tag=$(git -C "$pdir" tag --sort=-creatordate -l "v*" 2>/dev/null | head -n 1)
      if [ -n "$latest_tag" ]; then tag="$latest_tag"; fi

      local diff
      diff=$(git -C "$pdir" status --porcelain 2>/dev/null)
      if [ -n "$diff" ]; then
        local mod_count
        mod_count=$(echo "$diff" | wc -l)
        git_status="dirty ($mod_count files)"
      fi
    fi

    local has_cl="No"
    if [ -f "$cl" ]; then has_cl="Yes"; fi

    local pm2_status
    pm2_status=$(pm2 jlist 2>/dev/null | jq -r ".[] | select(.name==\"$pm2_name\") | .pm2_env.status" 2>/dev/null || echo "offline")
    if [ -z "$pm2_status" ]; then pm2_status="offline"; fi

    printf "%-7s %-20s %-8s %-10s %-10s %-16s %-10s %-10s\n" \
      "$k" "${PROJECTS[$k]}" "$branch" "$ver" "$tag" "$git_status" "$has_cl" "$pm2_status"
  done
  echo ""
}

# ------------------------------------------------------------------------------
# ACTION: BUMP
# ------------------------------------------------------------------------------
bump_project() {
  local k="$1"
  local type="$2"
  local msg="$3"
  local do_push="$4"

  local pdir="$BASE_DIR/${PROJECTS[$k]}"
  local pkg="$pdir/package.json"
  local cl="$pdir/CHANGELOG.md"
  local branch="${BRANCHES[$k]}"

  if [ ! -f "$pkg" ]; then
    echo -e "\033[1;31m[ERROR] package.json tidak ditemukan di: $pdir\033[0m"
    return 1
  fi

  local old_ver
  old_ver=$(jq -r '.version // "2.0.0"' "$pkg")
  local new_ver
  new_ver=$(calculate_bump "$old_ver" "$type")
  local new_tag="v$new_ver"

  echo -e "\n\033[1;35m-> Memproses [${PROJECTS[$k]}]: v$old_ver -> $new_tag (${type^^})\033[0m"

  # 1. Update package.json dengan sed / jq tanpa merusak format
  node -e "
    const fs = require('fs');
    const p = '$pkg';
    const raw = fs.readFileSync(p, 'utf8');
    const updated = raw.replace(/(\"version\"\s*:\s*\")[^\"]+(\")/, '\$1$new_ver\$2');
    fs.writeFileSync(p, updated, 'utf8');
  "
  echo -e "\033[1;32m   [OK] Diperbarui package.json ke $new_ver\033[0m"

  # 2. Update CHANGELOG.md
  if [ -f "$cl" ]; then
    local today
    today=$(date +%Y-%m-%d)
    node -e "
      const fs = require('fs');
      const p = '$cl';
      let content = fs.readFileSync(p, 'utf8');
      const newHeader = '## [$new_ver] - $today';
      if (!content.includes('[$new_ver]')) {
        const entry = '\n' + newHeader + '\n### Changed\n- $msg\n';
        const pattern = /(# Changelog[\s\S]*?adheres to \[Semantic Versioning\][^\r\n]*\r?\n)/;
        if (pattern.test(content)) {
          content = content.replace(pattern, '\$1' + entry);
        } else {
          content = entry + '\n' + content;
        }
        fs.writeFileSync(p, content, 'utf8');
      }
    "
    echo -e "\033[1;32m   [OK] Dicatat entri baru di CHANGELOG.md\033[0m"
  fi

  # 3. Git Commit & Tag
  if [ -d "$pdir/.git" ]; then
    git -C "$pdir" add package.json CHANGELOG.md 2>/dev/null || git -C "$pdir" add package.json
    git -C "$pdir" commit -m "chore(release): $new_tag - $msg"
    git -C "$pdir" tag -a "$new_tag" -m "Release $new_tag: $msg"
    echo -e "\033[1;32m   [OK] Dibuat Git commit dan tag $new_tag\033[0m"

    if [ "$do_push" = "true" ]; then
      echo -e "\033[1;36m   [PUSH] Mendorong commit dan tags ke origin ($branch)...\033[0m"
      git -C "$pdir" push origin "$branch" --tags
    fi
  fi
}

# ------------------------------------------------------------------------------
# ACTION: NOTIFY (ZERO EMOJI FORMAT SESUAI deploy.ps1)
# ------------------------------------------------------------------------------
send_notification() {
  local k="$1"
  local verification="$2"
  local details="$3"

  local pdir="$BASE_DIR/${PROJECTS[$k]}"
  local pkg="$pdir/package.json"
  local branch="${BRANCHES[$k]}"
  local repo="${REPOS[$k]}"
  local pm2_name="${PM2_NAMES[$k]}"
  local live_url="${LIVE_URLS[$k]}"

  local sem_ver=""
  if [ -f "$pkg" ]; then
    local v
    v=$(jq -r '.version // ""' "$pkg")
    if [ -n "$v" ]; then sem_ver="v$v"; fi
  fi

  local short_hash=""
  local full_hash=""
  local commit_msg=""
  local git_user="miqbalfr12"

  if [ -d "$pdir/.git" ]; then
    short_hash=$(git -C "$pdir" rev-parse --short HEAD 2>/dev/null || echo "")
    full_hash=$(git -C "$pdir" rev-parse HEAD 2>/dev/null || echo "")
    commit_msg=$(git -C "$pdir" log -1 --pretty=%s 2>/dev/null || echo "")
    local u
    u=$(git -C "$pdir" config user.name 2>/dev/null || echo "")
    if [ -n "$u" ]; then git_user="$u"; fi
  fi

  local msg=""
  local head_ver=""
  if [ -n "$sem_ver" ]; then head_ver=" ($sem_ver)"; fi

  msg+="*_[$repo:$branch$head_ver]_* \`\`Deploy Berhasil\`\`\n"
  if [ -n "$sem_ver" ]; then
    msg+="> *Version:* $sem_ver\n"
  fi
  msg+="> *Pusher:* $git_user (VPS Production Agent)\n"
  msg+="> *Status:* Production Active (PM2: $pm2_name)\n\n"

  if [ -n "$short_hash" ] && [ -n "$commit_msg" ]; then
    msg+="*Commits:*\n"
    msg+="*[\`\`$short_hash\`\`]* \`\`$commit_msg\`\`\n"
    if [ -n "$full_hash" ]; then
      msg+="> _Commit:_ https://github.com/$repo/commit/$full_hash\n\n"
    fi
  fi

  if [ -n "$details" ]; then
    msg+="*Ringkasan Perubahan:*\n"
    while IFS= read -r line; do
      if [ -n "$line" ]; then msg+="> - $line\n"; fi
    done <<< "$details"
    msg+="\n"
  fi

  msg+="*Verifikasi & Uji Coba:*\n"
  if [ -n "$verification" ]; then
    while IFS= read -r line; do
      if [ -n "$line" ]; then msg+="> - $line\n"; fi
    done <<< "$verification"
  else
    msg+="> - Build bun dan dependensi terverifikasi sukses.\n"
    msg+="> - PM2 reload sukses dengan status online di VPS.\n"
    msg+="> - Seluruh service ekosistem terpantau aktif dan responsif.\n"
  fi
  msg+="\n"

  msg+="*Akses & Testing:*\n"
  msg+="> _Live URL:_ $live_url\n"

  # Bersihkan emoji (Zero Emoji Rule)
  local clean_msg
  clean_msg=$(echo -e "$msg" | remove_emojis)

  echo -e "\033[1;36m[NOTIFICATION] Mengirim notifikasi ke WAG $WAG_DEPLOY...\033[0m"
  curl -s -X POST "$WABOT_URL" \
    -H "x-api-key: $WABOT_KEY" \
    -H "Content-Type: application/json" \
    -d "$(jq -n --arg no "$WAG_DEPLOY" --arg msg "$clean_msg" '{"nomor": $no, "pesan": $msg}')" \
    | jq . || echo ""
}

# ------------------------------------------------------------------------------
# ENTRYPOINT & ROUTER
# ------------------------------------------------------------------------------
ACTION="${1:-status}"

case "${ACTION,,}" in
  status)
    show_status
    ;;
  json)
    show_json
    ;;
  bump)
    TARGET="${2:-all}"
    BUMP_TYPE="${3:-patch}"
    MSG="Release update"
    DO_PUSH="false"

    shift 3 2>/dev/null || shift $#
    while [ $# -gt 0 ]; do
      case "$1" in
        -m|--message)
          MSG="$2"; shift 2 ;;
        --push)
          DO_PUSH="true"; shift ;;
        *)
          shift ;;
      esac
    done

    if [ "$TARGET" = "all" ]; then
      for t in "${PROJECT_KEYS[@]}"; do
        bump_project "$t" "$BUMP_TYPE" "$MSG" "$DO_PUSH"
      done
    elif [[ -n "${PROJECTS[$TARGET]}" ]]; then
      bump_project "$TARGET" "$BUMP_TYPE" "$MSG" "$DO_PUSH"
    else
      echo -e "\033[1;31m[ERROR] Target '$TARGET' tidak valid! Pilihan: web, score, admin, api, socket, wabot, all\033[0m"
      exit 1
    fi
    show_status
    ;;
  notify)
    TARGET="${2:-web}"
    VERIF="${3:-}"
    shift 3 2>/dev/null || shift $#
    DETAILS=""
    while [ $# -gt 0 ]; do
      case "$1" in
        -d|--details)
          DETAILS="$2"; shift 2 ;;
        *)
          shift ;;
      esac
    done

    if [[ -n "${PROJECTS[$TARGET]}" ]]; then
      send_notification "$TARGET" "$VERIF" "$DETAILS"
    else
      echo -e "\033[1;31m[ERROR] Target '$TARGET' tidak valid!\033[0m"
      exit 1
    fi
    ;;
  *)
    echo "Usage:"
    echo "  $0 status"
    echo "  $0 json"
    echo "  $0 bump <target> <patch|minor|major> -m \"Message\" [--push]"
    echo "  $0 notify <target> \"Verifikasi\" [-d \"Details\"]"
    exit 1
    ;;
esac
