#!/bin/bash

# Configuration
WABOT_URL="https://wabot.sangsakala.com/webhook-kirim"
API_KEY="SANGSAKALA_RAHASIA_123"
WAG_ID="120363432450781594@g.us"
STATE_FILE="/home/sangsakala/.last_notified_log_size"

# Calculate total size of all logs folders (api, socket, wabot) in MB
SIZE_KB=$(du -sk /home/sangsakala/sangsakala-*/logs 2>/dev/null | awk '{total += $1} END {print total}')
if [ -z "$SIZE_KB" ]; then
    SIZE_KB=0
fi

SIZE_MB=$((SIZE_KB / 1024))
CURRENT_HUNDRED=$((SIZE_MB / 100))

# Read last notified hundred
if [ -f "$STATE_FILE" ]; then
    LAST_NOTIFIED=$(cat "$STATE_FILE")
else
    LAST_NOTIFIED=0
fi

# Check if we crossed a new 100MB threshold
if [ "$CURRENT_HUNDRED" -gt "$LAST_NOTIFIED" ] && [ "$CURRENT_HUNDRED" -gt 0 ]; then
    THRESHOLD=$((CURRENT_HUNDRED * 100))
    MESSAGE="*LOG STORAGE ALERT*\n> Environment: \`Production VPS\`\n> Issue: \`Log Files are growing\`\n\n*Detail:*\n> - *Total Size:* \`${SIZE_MB} MB\`\n> - *Threshold Reached:* \`${THRESHOLD} MB\`\n> - *Action:* \`Please consider rotating or downloading old logs from the VPS to save disk space.\`"
    
    # Send to WAG
    curl -s -X POST "$WABOT_URL" \
      -H "x-api-key: $API_KEY" \
      -H "Content-Type: application/json" \
      -d "{\"nomor\": \"$WAG_ID\", \"pesan\": \"$MESSAGE\"}"
      
    # Update state
    echo "$CURRENT_HUNDRED" > "$STATE_FILE"
fi
