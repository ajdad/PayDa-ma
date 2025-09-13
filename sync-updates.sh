#!/bin/bash

# الألوان للعرض
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# -------------------------
# إعدادات المشروع
# -------------------------
LOCAL_PATH="/Users/waffer/MLKH"
UPLOADS="$LOCAL_PATH/public/uploads/"
SQL_FILE="$LOCAL_PATH/new_record.sql"     # سجل واحد محليًا
SERVER_USER="root"
SERVER_IP="31.97.159.26"
SERVER_PATH="/root/MLKH"
SERVER_DB="$SERVER_PATH/database.sqlite"
SERVER_JS="$SERVER_PATH/index.js"

# -------------------------
# رفع الصور فقط
# -------------------------
echo -e "${BLUE}📤 رفع الصور الجديدة في uploads...${NC}"
rsync -avzu --progress "$UPLOADS" "$SERVER_USER@$SERVER_IP:$SERVER_PATH/public/uploads/"

echo -e "${GREEN}✅ تم رفع الصور بنجاح${NC}"

# -------------------------
# رفع سجل SQL واحد فقط (اختياري)
# -------------------------
if [ -f "$SQL_FILE" ]; then
    echo -e "${BLUE}📄 رفع سجل SQL واحد...${NC}"
    scp "$SQL_FILE" "$SERVER_USER@$SERVER_IP:$SERVER_PATH/"
    echo -e "${BLUE}📥 استيراد السجل في قاعدة البيانات...${NC}"
    ssh "$SERVER_USER@$SERVER_IP" "sqlite3 $SERVER_DB < $SERVER_PATH/$(basename $SQL_FILE)"
    echo -e "${GREEN}✅ تم استيراد السجل بنجاح${NC}"
else
    echo -e "${YELLOW}⚠️ ملف SQL $SQL_FILE غير موجود، تخطيت رفع السجل${NC}"
fi

# -------------------------
# إعادة تشغيل السيرفر Node.js
# -------------------------
echo -e "${BLUE}🔄 إعادة تشغيل السيرفر Node.js...${NC}"
ssh "$SERVER_USER@$SERVER_IP" "pkill node; nohup node $SERVER_JS > /dev/null 2>&1 &"

echo -e "${GREEN}✅ تم إعادة تشغيل السيرفر بنجاح!${NC}"
