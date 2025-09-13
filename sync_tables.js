const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const { exec } = require('child_process');

// إعداد قاعدة البيانات المحلية
const localDB = new sqlite3.Database('./database.sqlite');

// إعدادات الاستضافة
const remoteUser = 'root';
const remoteHost = '31.97.159.26';
const remotePath = '/root/MLKH/';

// جدول لتحديثه (يمكنك عمل مصفوفة لجداول متعددة)
const tables = ['Pages', 'Products', 'Orders']; // عدل حسب الجداول اللي بغيت

tables.forEach(table => {
  // اختيار الصفوف الجديدة أو المعدلة فقط
  const query = `SELECT * FROM ${table} WHERE updatedAt > datetime('now', '-1 day');`;

  localDB.all(query, (err, rows) => {
    if (err) {
      console.error(`خطأ في جلب البيانات من ${table}:`, err);
      return;
    }

    if (rows.length === 0) {
      console.log(`لا توجد بيانات جديدة في الجدول ${table}`);
      return;
    }

    // إنشاء ملف SQL مؤقت للصفوف الجديدة
    const sqlStatements = rows.map(row => {
      const columns = Object.keys(row).map(c => `"${c}"`).join(', ');
      const values = Object.values(row).map(v => v === null ? 'NULL' : `'${v.toString().replace(/'/g, "''")}'`).join(', ');
      return `INSERT OR REPLACE INTO "${table}" (${columns}) VALUES (${values});`;
    }).join('\n');

    const fileName = `./${table}_to_upload.sql`;
    fs.writeFileSync(fileName, sqlStatements);
    console.log(`تم إنشاء الملف: ${fileName}`);

    // رفع الملف للاستضافة
    const scpCommand = `scp ${fileName} ${remoteUser}@${remoteHost}:${remotePath}`;
    exec(scpCommand, (err, stdout, stderr) => {
      if (err) {
        console.error(`خطأ في رفع ${table} إلى الاستضافة:`, err);
      } else {
        console.log(`تم رفع ${table} إلى الاستضافة بنجاح!`);

        // استيراد البيانات على السيرفر مباشرة (اختياري)
        const sshCommand = `ssh ${remoteUser}@${remoteHost} "sqlite3 ${remotePath}database.sqlite < ${remotePath}${table}_to_upload.sql"`;
        exec(sshCommand, (err, stdout, stderr) => {
          if (err) console.error(`خطأ في استيراد ${table} على السيرفر:`, err);
          else console.log(`تم استيراد ${table} بنجاح على السيرفر`);
        });
      }
    });
  });
});
