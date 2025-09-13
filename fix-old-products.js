// سكريبت لإصلاح المنتجات والطلبات القديمة بدون userId
// يربط المنتجات والطلبات القديمة بأول مستخدم في جدول users

const { Sequelize, DataTypes } = require('sequelize');
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: 'database.sqlite',
  logging: false
});

const User = sequelize.define('User', {
  username: DataTypes.STRING,
  // ...existing code...
});

const Product = sequelize.define('Product', {
  name: DataTypes.STRING,
  userId: DataTypes.INTEGER,
  // ...existing code...
});

const Order = sequelize.define('Order', {
  productId: DataTypes.INTEGER,
  userId: DataTypes.INTEGER,
  // ...existing code...
});

async function fixOldRecords() {
  await sequelize.authenticate();
  await sequelize.sync();
  const firstUser = await User.findOne();
  if (!firstUser) {
    console.log('لا يوجد مستخدمون في قاعدة البيانات.');
    return;
  }
  // إصلاح المنتجات
  const products = await Product.findAll({ where: { userId: null } });
  for (const p of products) {
    p.userId = firstUser.id;
    await p.save();
    console.log(`تم تحديث المنتج: ${p.name}`);
  }
  // إصلاح الطلبات
  const orders = await Order.findAll({ where: { userId: null } });
  for (const o of orders) {
    o.userId = firstUser.id;
    await o.save();
    console.log(`تم تحديث الطلبية: ${o.id}`);
  }
  console.log('تم إصلاح جميع المنتجات والطلبات القديمة بنجاح.');
  await sequelize.close();
}

fixOldRecords();