#!/bin/bash

# Configuration
BACKUP_DIR="/home/sangsakala/db_backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
FILENAME="vps_sangsakala_$TIMESTAMP.dump"
FILEPATH="$BACKUP_DIR/$FILENAME"
WABOT_URL="https://wabot.sangsakala.com/webhook-kirim"
API_KEY="SANGSAKALA_RAHASIA_123"
WAG_ID="120363432450781594@g.us"

# Create directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Dump database
export PGPASSWORD="sangsakala2026"
pg_dump -U sangsakala -d sangsakala -Fc -f "$FILEPATH"
DUMP_STATUS=$?

# Calculate size in MB
FILESIZE=$(stat -c%s "$FILEPATH")
FILESIZE_MB=$(echo "scale=2; $FILESIZE / 1048576" | bc)

# Cleanup files older than 14 days
find "$BACKUP_DIR" -type f -name "*.dump" -mtime +14 -exec rm {} \;

# Prepare Notification
if [ $DUMP_STATUS -eq 0 ]; then
  MESSAGE="*DATABASE BACKUP ALERT (CRON AUTOMATIC)*\n> Environment: \`Production VPS\`\n> Action: \`Daily Scheduled Backup\`\n\n*Detail Backup:*\n> - *File:* \`$FILENAME\`\n> - *Size:* \`${FILESIZE_MB} MB\`\n> - *Status:* \`Success (Saved to /home/sangsakala/db_backups)\`\n> - *Retention:* \`Old backups (>14d) cleaned up.\`"
else
  MESSAGE="*DATABASE BACKUP ALERT (CRON AUTOMATIC)*\n> Environment: \`Production VPS\`\n> Action: \`Daily Scheduled Backup\`\n\n*Status:* \`FAILED TO CREATE DUMP!\`"
fi

# Send to WAG
curl -s -X POST "$WABOT_URL" \
  -H "x-api-key: $API_KEY" \
  -H "Content-Type: application/json" \
  -d "{\"nomor\": \"$WAG_ID\", \"pesan\": \"$MESSAGE\"}"
