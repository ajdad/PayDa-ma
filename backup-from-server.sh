#!/bin/bash

# الألوان للعرض
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# معلومات الخادم
SERVER_USER="root"
SERVER_IP="31.97.159.26"
SERVER_PATH="/root/MLKH"
LOCAL_PATH="/Users/waffer/MLKH"

echo -e "${BLUE}💾 نسخ احتياطي من قاعدة بيانات الخادم...${NC}"

# إنشاء اسم الملف بالتاريخ والوقت
BACKUP_NAME="database_server_backup_$(date +%Y%m%d_%H%M%S).sqlite"

# نسخ قاعدة البيانات من الخادم إلى المحلي
echo -e "${YELLOW}📥 تحميل قاعدة البيانات من الخادم...${NC}"
scp $SERVER_USER@$SERVER_IP:$SERVER_PATH/database.sqlite $LOCAL_PATH/$BACKUP_NAME

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ تم إنشاء النسخة الاحتياطية بنجاح!${NC}"
    echo -e "${BLUE}📁 الملف: $BACKUP_NAME${NC}"
    echo -e "${YELLOW}📊 حجم الملف:${NC}"
    ls -lh $LOCAL_PATH/$BACKUP_NAME | awk '{print $5}'
else
    echo -e "${RED}❌ فشل في إنشاء النسخة الاحتياطية${NC}"
    exit 1
fi
