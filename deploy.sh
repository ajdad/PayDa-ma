#!/bin/bash

# الألوان للعرض
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# معلومات الخادم
SERVER_USER="root"
SERVER_IP="31.97.159.26"
SERVER_PATH="/root/MLKH"
LOCAL_PATH="/Users/waffer/MLKH"

echo -e "${BLUE}🚀 بدء عملية النشر الآمن...${NC}"

# إنشاء نسخة احتياطية من قاعدة البيانات المحلية
echo -e "${YELLOW}📦 إنشاء نسخة احتياطية من قاعدة البيانات المحلية...${NC}"
npm run backup

# إنشاء نسخة احتياطية من قاعدة البيانات على الخادم
echo -e "${YELLOW}💾 إنشاء نسخة احتياطية من قاعدة البيانات على الخادم...${NC}"
ssh $SERVER_USER@$SERVER_IP "cd $SERVER_PATH && cp database.sqlite database_backup_server_$(date +%Y%m%d_%H%M%S).sqlite"

# نشر الملفات مع استثناء قاعدة البيانات والملفات الحساسة
echo -e "${BLUE}📤 رفع الملفات إلى الخادم...${NC}"
rsync -avz \
  --exclude 'node_modules/' \
  --exclude '.git/' \
  --exclude '.env' \
  --exclude 'database.sqlite' \
  --exclude 'database_backup_*.sqlite' \
  --exclude 'public/uploads/' \
  --exclude 'server.log' \
  --exclude '.DS_Store' \
  --progress \
  $LOCAL_PATH/ $SERVER_USER@$SERVER_IP:$SERVER_PATH/

# التأكد من وجود مجلد uploads على الخادم
echo -e "${YELLOW}📁 التأكد من وجود مجلد uploads...${NC}"
ssh $SERVER_USER@$SERVER_IP "mkdir -p $SERVER_PATH/public/uploads"

# تشغيل migrations على الخادم (إن وجدت)
echo -e "${YELLOW}🔄 تحديث قاعدة البيانات على الخادم...${NC}"
ssh $SERVER_USER@$SERVER_IP "cd $SERVER_PATH && npm install --production"

# إعادة تشغيل التطبيق
echo -e "${GREEN}🔄 إعادة تشغيل التطبيق...${NC}"
ssh $SERVER_USER@$SERVER_IP "pm2 restart mlkh || pm2 start index.js --name mlkh"

# التحقق من حالة التطبيق
echo -e "${BLUE}✅ التحقق من حالة التطبيق...${NC}"
ssh $SERVER_USER@$SERVER_IP "pm2 status mlkh"

echo -e "${GREEN}🎉 تم النشر بنجاح!${NC}"
echo -e "${YELLOW}ملاحظة: تم الحفاظ على قاعدة البيانات والصور المرفوعة على الخادم${NC}"
