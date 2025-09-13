require('dotenv').config();
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
const sequelize = new Sequelize({ dialect: 'sqlite', storage: 'database.sqlite' });

// إضافة حقل role وstatus لنموذج User
const User = sequelize.define('User', {
  username: { type: DataTypes.STRING, unique: true, allowNull: false },
  password: { type: DataTypes.STRING, allowNull: false },
  plainPassword: { type: DataTypes.STRING },
  storeName: { type: DataTypes.STRING },
  phone: { type: DataTypes.STRING },
  email: { type: DataTypes.STRING },
  facebook: { type: DataTypes.STRING },
  instagram: { type: DataTypes.STRING },
  whatsapp: { type: DataTypes.STRING },
  website: { type: DataTypes.STRING },
  avatar: { type: DataTypes.STRING },
  cover: { type: DataTypes.STRING },
  storeDescription: { type: DataTypes.TEXT },
  role: { type: DataTypes.STRING, defaultValue: 'seller' }, // admin, seller
  status: { type: DataTypes.STRING, defaultValue: 'pending' }, // pending, approved, rejected
  subscriptionType: { type: DataTypes.STRING, defaultValue: 'paid' }, // free, paid
  storeRating: { type: DataTypes.FLOAT, defaultValue: 0 }, // متوسط تقييم المتجر
  storeRatingCount: { type: DataTypes.INTEGER, defaultValue: 0 } // عدد التقييمات
});

const Product = sequelize.define('Product', {
  name: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT },
  price: { type: DataTypes.FLOAT, allowNull: false },
  discountPrice: { type: DataTypes.FLOAT },
  stock: { type: DataTypes.INTEGER, defaultValue: 0 },
  category: { type: DataTypes.STRING },
  externalLink: { type: DataTypes.STRING },
  image: { type: DataTypes.STRING },
  images: { type: DataTypes.TEXT }, // JSON array of image filenames
  status: { type: DataTypes.STRING, defaultValue: 'pending' } // pending, approved, rejected
});

const Order = sequelize.define('Order', {
  orderNumber: { type: DataTypes.STRING, unique: true },
  customerName: { type: DataTypes.STRING },
  customerPhone: { type: DataTypes.STRING },
  customerEmail: { type: DataTypes.STRING },
  customerAddress: { type: DataTypes.STRING }, // <-- إضافة العنوان
  totalAmount: { type: DataTypes.FLOAT },
  status: { type: DataTypes.STRING, defaultValue: 'new' }, // new, awaiting, confirmed, processing, shipped, cancelled, completed, returned
  lastContact: { type: DataTypes.DATE },
  trackingNumber: { type: DataTypes.STRING },
  shippingCompany: { type: DataTypes.STRING },
  shippingUrl: { type: DataTypes.STRING },
  cancelReason: { type: DataTypes.STRING },
  deliveredAt: { type: DataTypes.DATE },
  returnStatus: { type: DataTypes.STRING }, // pending, received, refunded
  returnNote: { type: DataTypes.STRING },
  productId: { type: DataTypes.INTEGER, allowNull: false } // <-- ربط الطلبية بالمنتج
});

// نموذج تقييم المنتج
const Review = sequelize.define('Review', {
  productId: { type: DataTypes.INTEGER, allowNull: false },
  rating: { type: DataTypes.INTEGER, allowNull: false },
  comment: { type: DataTypes.STRING },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
});

// إضافة علاقة userId للمنتجات والطلبيات
Product.belongsTo(User, { foreignKey: 'userId' });
Order.belongsTo(User, { foreignKey: 'userId' });

// نموذج الشارة (Badge)
const Badge = sequelize.define('Badge', {
  title: { type: DataTypes.STRING }, // اسم الشارة (مثلاً: ذهبية، فضية، مميزة)
  description: { type: DataTypes.STRING },
  color: { type: DataTypes.STRING }, // لون الشارة (اختياري)
  icon: { type: DataTypes.STRING }, // أيقونة الشارة (اختياري)
  storeRating: { type: DataTypes.FLOAT, defaultValue: 0 },
  storeRatingCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  userId: { type: DataTypes.INTEGER, allowNull: false }
});
Badge.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(Badge, { foreignKey: 'userId' });

const ContactMessage = sequelize.define('ContactMessage', {
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false },
  message: { type: DataTypes.TEXT, allowNull: false },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
});

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({ secret: 'secret-key', resave: false, saveUninitialized: false }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.render('index');
});

app.get('/register', (req, res) => {
  // إذا لم يتم تمرير نوع الباقة، حول المستخدم إلى صفحة الباقات
  if (!req.query.subscriptionType) {
    return res.redirect('/subscription');
  }
  const subscriptionType = req.query.subscriptionType === 'free' ? 'free' : (req.query.subscriptionType === 'paid' ? 'paid' : '');
  res.render('register', { error: null, success: null, subscriptionType });
});

app.post('/register', async (req, res) => {
  // تأكد من استقبال نوع الباقة بشكل صحيح
  const { username, password, phone, storeName } = req.body;
  let subscriptionType = req.body.subscriptionType;
  if (subscriptionType !== 'free' && subscriptionType !== 'paid') subscriptionType = 'paid';
  if (!username || !password || !phone || !storeName) return res.render('register', { error: 'جميع الحقول مطلوبة', success: null, subscriptionType });
  try {
    const hash = await bcrypt.hash(password, 10);
    await User.create({ username, password: hash, plainPassword: password, phone, storeName, role: 'seller', status: 'pending', subscriptionType });
    res.render('register', { error: null, success: 'تم تسجيل الحساب بنجاح. سيتم مراجعة طلبك من الإدارة وتفعيل الحساب قريباً.', subscriptionType });
  } catch (e) {
    res.render('register', { error: 'اسم المستخدم مستخدم بالفعل', success: null, subscriptionType });
  }
});

app.get('/login', (req, res) => {
  res.render('login', { error: null });
});

app.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ where: { username } });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.render('login', { error: 'بيانات الدخول غير صحيحة' });
  }
  // منع دخول المتاجر غير الموافق عليها
  if (user.role === 'seller' && user.status !== 'approved') {
    return res.render('login', { error: 'حسابك قيد المراجعة أو موقوف. لا يمكنك الدخول حتى يتم الموافقة من الإدارة.' });
  }
  req.session.userId = user.id;
  res.redirect('/dashboard');
});

app.get('/dashboard', async (req, res) => {
  if (!req.session.userId) return res.redirect('/login');
  let user = null;
  let products = [];
  let productsMap = {};
  let ordersRaw = [];
  let orders = [];
  try {
    user = await User.findByPk(req.session.userId);
    products = await Product.findAll({ where: { userId: req.session.userId } });
    products.forEach(p => { productsMap[p.id] = p; });
    ordersRaw = await Order.findAll({ where: { userId: req.session.userId }, order: [['createdAt', 'DESC']] });
    orders = ordersRaw.map(o => {
      let product = productsMap[o.productId];
      return {
        ...o.toJSON(),
        productName: product ? product.name : '-',
        productImage: (product && product.image) ? product.image : null
      };
    });
  } catch (err) {
    console.error('خطأ أثناء جلب بيانات لوحة التحكم:', err);
    return res.status(500).render('error', { message: 'حدث خطأ أثناء جلب بيانات لوحة التحكم.' });
  }
  res.render('dashboard', {
    username: user ? user.username : '',
    user,
    products,
    orders,
    totalOrders: orders.length,
    confirmed: orders.filter(o => o.status === 'confirmed').length,
    shipped: orders.filter(o => o.status === 'shipped').length,
    delivered: orders.filter(o => o.status === 'delivered').length,
    pending: orders.filter(o => o.status === 'processing').length
  });
});

app.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

// إضافة منتج جديد
const upload = multer({ dest: path.join(__dirname, 'public', 'uploads') });

app.post('/add-product', upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'images', maxCount: 10 }
]), async (req, res) => {
  if (!req.session.userId) return res.redirect('/login');
  const { name, description, price, discountPrice, stock, category, externalLink } = req.body;
  let image = req.files['image'] && req.files['image'][0] ? req.files['image'][0].filename : '';
  let images = req.files['images'] ? req.files['images'].map(f => f.filename) : [];
  
  try {
    await Product.create({
      name,
      description,
      price,
      discountPrice,
      stock,
      category,
      externalLink,
      image,
      images: JSON.stringify(images),
      userId: req.session.userId // ربط المنتج بالمستخدم
    });
    
    // إذا كان الطلب من AJAX، أرجع JSON
    if (req.headers['content-type'] && req.headers['content-type'].includes('multipart/form-data') && 
        req.headers['x-requested-with'] === 'XMLHttpRequest') {
      return res.json({ success: true, message: 'تمت إضافة المنتج بنجاح' });
    }
    
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Error adding product:', error);
    if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
      return res.status(500).json({ success: false, message: 'حدث خطأ أثناء إضافة المنتج' });
    }
    res.redirect('/dashboard');
  }
});

app.get('/add-product', (req, res) => res.redirect('/dashboard'));

// حذف منتج
app.post('/delete-product', async (req, res) => {
  if (!req.session.userId) return res.redirect('/login');
  const { id } = req.body;
  if (!id) return res.redirect('/dashboard');
  await Product.destroy({ where: { id, userId: req.session.userId } });
  res.redirect('/dashboard');
});

// صفحة تعديل المنتج
app.get('/edit-product', async (req, res) => {
  if (!req.session.userId) return res.redirect('/login');
  const id = req.query.id;
  if (!id) return res.status(400).render('error', { message: 'معرّف المنتج غير موجود في الرابط.' });
  const product = await Product.findOne({ where: { id, userId: req.session.userId } });
  if (!product) return res.status(404).render('error', { message: 'المنتج المطلوب غير موجود في قاعدة البيانات.' });
  res.render('edit-product', { product });
});

app.post('/edit-product', upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'images', maxCount: 10 }
]), async (req, res) => {
  if (!req.session.userId) return res.redirect('/login');
  const body = req.body || {};
  const id = body.id;
  const name = body.name;
  const description = body.description;
  const price = body.price;
  const discountPrice = body.discountPrice;
  const stock = body.stock;
  const category = body.category;
  const externalLink = body.externalLink;
  if (!id) return res.redirect('/dashboard');
  let image = req.files && req.files['image'] && req.files['image'][0] ? req.files['image'][0].filename : undefined;
  let images = req.files && req.files['images'] ? req.files['images'].map(f => f.filename) : undefined;
  
  try {
    const product = await Product.findOne({ where: { id, userId: req.session.userId } });
    if (!product) return res.redirect('/dashboard');
    
    const updateData = { name, description, price, discountPrice, stock, category, externalLink };
    if (image) updateData.image = image;
    if (images && images.length) updateData.images = JSON.stringify(images);
    
    await Product.update(updateData, { where: { id, userId: req.session.userId } });
    
    // إذا كان الطلب من AJAX، أرجع JSON
    if (req.headers['content-type'] && req.headers['content-type'].includes('multipart/form-data') && 
        req.headers['x-requested-with'] === 'XMLHttpRequest') {
      return res.json({ success: true, message: 'تم تحديث المنتج بنجاح' });
    }
    
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Error editing product:', error);
    if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
      return res.status(500).json({ success: false, message: 'حدث خطأ أثناء تحديث المنتج' });
    }
    res.redirect('/dashboard');
  }
});

// صفحة عرض تفاصيل منتج
app.get('/product/:id', async (req, res) => {
  const id = req.params.id;
  if (!id) return res.status(400).render('error', { message: 'معرّف المنتج غير موجود في الرابط.' });
  const product = await Product.findByPk(id);
  if (!product || product.status === 'pending') {
    return res.status(404).render('error', { message: 'المنتج المطلوب غير متاح حالياً.' });
  }
  // جلب التاجر المرتبط بالمنتج
  let vendor = null;
  if (product.userId) {
    vendor = await User.findByPk(product.userId);
  }
  // جلب التقييمات الخاصة بالمنتج
  let reviews = [];
  let reviewsCount = 0;
  let rating = 0;
  try {
    reviews = await Review.findAll({ where: { productId: id }, order: [['createdAt', 'DESC']] });
    reviewsCount = reviews.length;
    if (reviewsCount > 0) {
      rating = reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviewsCount;
    }
  } catch (e) { reviews = []; }
  // تمرير عدد التقييمات ومتوسط التقييم مع بيانات المنتج
  const productData = product.toJSON();
  productData.reviewsCount = reviewsCount;
  productData.rating = rating;
  // تمرير بيانات التاجر داخل كائن المنتج
  productData.vendorName = vendor ? (vendor.storeName || vendor.name || vendor.username) : '';
  productData.vendorUsername = vendor ? vendor.username : '';
  productData.vendorAvatar = vendor ? vendor.avatar : '';
  productData.vendorDescription = vendor ? (vendor.storeDescription || vendor.description || '') : '';
  res.render('product-view', { product: productData, reviews });
});

// إضافة route جديد لإرجاع بيانات المنتج بصيغة JSON
app.get('/product/:id/json', async (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: 'يجب تسجيل الدخول أولاً' });
  
  const id = req.params.id;
  if (!id) return res.status(400).json({ error: 'معرّف المنتج غير موجود في الرابط.' });
  
  // البحث عن المنتج والتأكد من أنه يخص المستخدم الحالي
  const product = await Product.findOne({ 
    where: { 
      id: id, 
      userId: req.session.userId 
    } 
  });
  
  if (!product) return res.status(404).json({ error: 'المنتج المطلوب غير موجود أو ليس لديك صلاحية للوصول إليه.' });
  
  res.json(product);
});

// عرض صفحة التاجر (vendor-profile)
app.get('/vendor-profile/:username', async (req, res) => {
  const username = req.params.username;
  const user = await User.findOne({ where: { username } });
  if (!user) return res.status(404).render('error', { message: 'التاجر غير موجود.' });
  // جلب جميع المنتجات المرتبطة بهذا التاجر بدون شرط الحالة
  const products = await Product.findAll({ where: { userId: user.id } });

  // طباعة عدد المنتجات في الطرفية للفحص
  console.log(`عدد المنتجات المرتبطة بالتاجر ${username}:`, products.length);

  // حساب التقييمات لكل منتج
  const productsWithRatings = await Promise.all(products.map(async (product) => {
    let reviews = [];
    let reviewsCount = 0;
    let rating = 0;
    try {
      reviews = await Review.findAll({ where: { productId: product.id } });
      reviewsCount = reviews.length;
      if (reviewsCount > 0) {
        rating = reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviewsCount;
      }
    } catch (e) { 
      reviews = []; 
    }
    
    const productData = product.toJSON();
    productData.reviewsCount = reviewsCount;
    productData.rating = rating;
    productData.ratingCount = reviewsCount; // للتوافق مع الـ template
    return productData;
  }));
  
  // تمرير بيانات التاجر باسم vendor لتوافق EJS
  res.render('vendor-profile', { vendor: user, products: productsWithRatings });
});

// إضافة route لحفظ إعدادات التاجر (اسم، متجر، هاتف، بريد، سوشيال، موقع، كلمة سر، لوجو، غلاف) مع دعم رفع الصور.
app.post('/update-settings', upload.fields([
  { name: 'avatar', maxCount: 1 },
  { name: 'cover', maxCount: 1 }
]), async (req, res) => {
  if (!req.session.userId) return res.redirect('/login');
  const user = await User.findByPk(req.session.userId);
  if (!user) return res.redirect('/login');
  const body = req.body || {};
  const updateData = {
    username: body.username,
    storeName: body.storeName,
    phone: body.phone,
    email: body.email,
    facebook: body.facebook,
    instagram: body.instagram,
    whatsapp: body.whatsapp,
    website: body.website,
    storeDescription: body.storeDescription
  };
  if (req.files && req.files['avatar'] && req.files['avatar'][0]) updateData.avatar = '/uploads/' + req.files['avatar'][0].filename;
  if (req.files && req.files['cover'] && req.files['cover'][0]) updateData.cover = '/uploads/' + req.files['cover'][0].filename;
  if (body.password && body.password.length > 3) {
    const hash = await bcrypt.hash(body.password, 10);
    updateData.password = hash;
    updateData.plainPassword = body.password;
  }
  await User.update(updateData, { where: { id: user.id } });
  res.redirect('/dashboard');
});

// عرض لوحة الطلبيات
app.get('/orders', (req, res) => {
  // إعادة التوجيه للوحة التحكم مباشرة
  res.redirect('/dashboard');
});

// تغيير حالة الطلب
app.post('/order/:id/status', async (req, res) => {
  if (!req.session.userId) return res.status(403).json({ error: 'غير مصرح' });
  const { id } = req.params;
  const { status } = req.body;
  await Order.update({ status }, { where: { id } });
  res.json({ success: true });
});

// عرض تفاصيل الطلب
app.get('/order/:id', async (req, res) => {
  if (!req.session.userId) return res.redirect('/login');
  const order = await Order.findByPk(req.params.id);
  if (!order) return res.status(404).render('error', { message: 'الطلب غير موجود' });
  res.render('order-view', { order });
});

// إضافة طلبية جديدة (API)
app.post('/add-order', async (req, res) => {
  if (!req.session.userId) return res.status(403).json({ error: 'غير مصرح' });
  const { customerName, customerPhone, customerEmail, customerAddress, totalAmount, status, productId } = req.body;
  if (!customerName || !customerPhone || !totalAmount || !status || !productId) {
    return res.status(400).json({ error: 'جميع الحقول مطلوبة' });
  }
  const product = await Product.findByPk(productId);
  if (!product) return res.status(400).json({ error: 'المنتج غير موجود' });
  const orderNumber = 'ORD-' + Math.floor(Math.random()*1000000);
  const order = await Order.create({
    customerName,
    customerPhone,
    customerEmail,
    customerAddress,
    totalAmount,
    status,
    productId,
    orderNumber,
    createdAt: new Date(),
    userId: req.session.userId // ربط الطلبية بالمستخدم
  });
  // دمج بيانات المنتج مع الطلبية الجديدة كما في /dashboard
  const orderObj = {
    ...order.toJSON(),
    productName: product.name || '-',
    productImage: product.image || ''
  };
  res.json({ success: true, order: orderObj });
});

// تعديل الطلبية (API)
app.post('/order/:id/edit', async (req, res) => {
  if (!req.session.userId) return res.status(403).json({ error: 'غير مصرح' });
  const { id } = req.params;
  const { customerName, customerPhone, customerEmail, customerAddress, totalAmount, status, productId } = req.body;
  if (!customerName || !customerPhone || !totalAmount || !status) {
    return res.status(400).json({ error: 'جميع الحقول مطلوبة' });
  }
  const order = await Order.findByPk(id);
  if (!order) return res.status(404).json({ error: 'الطلبية غير موجودة' });
  // إذا تم إرسال productId، تحقق من وجود المنتج
  let updateData = { customerName, customerPhone, customerEmail, customerAddress, totalAmount, status };
  if (productId) {
    const product = await Product.findByPk(productId);
    if (!product) return res.status(400).json({ error: 'المنتج غير موجود' });
    updateData.productId = productId;
  }
  await order.update(updateData);
  res.json({ success: true });
});

// API: جلب جميع الطلبات مع بيانات المنتجات (للكانبان)
app.get('/api/orders', async (req, res) => {
  if (!req.session.userId) return res.status(403).json({ error: 'غير مصرح' });
  const products = await Product.findAll({ where: { userId: req.session.userId } });
  const productsMap = {};
  products.forEach(p => { productsMap[p.id] = p; });
  const ordersRaw = await Order.findAll({ where: { userId: req.session.userId }, order: [['createdAt', 'DESC']] });
  const orders = ordersRaw.map(o => {
    let product = productsMap[o.productId];
    return {
      ...o.toJSON(),
      productName: product ? product.name : '-',
      productImage: (product && product.image) ? product.image : null
    };
  });
  res.json({ orders });
});

// API endpoint لجلب المنتجات المحدثة
app.get('/api/products', async (req, res) => {
  if (!req.session.userId) return res.status(403).json({ error: 'غير مصرح' });
  
  try {
    const products = await Product.findAll({ 
      where: { userId: req.session.userId },
      order: [['createdAt', 'DESC']]
    });
    res.json({ products });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: 'خطأ في جلب المنتجات' });
  }
});

// API: جلب كل المنتجات لجميع المتاجر
app.get('/api/all-products', async (req, res) => {
  const products = await Product.findAll({
    include: [{ model: User, attributes: ['id', 'username', 'storeName', 'avatar'] }],
    order: [['createdAt', 'DESC']]
  });
  res.json({ products });
});

// حماية صفحة الإدارة بحيث لا يدخلها إلا المستخدم الذي لديه role = 'admin'
function requireAdmin(req, res, next) {
  if (!req.session.userId) return res.redirect('/login');
  User.findByPk(req.session.userId).then(user => {
    if (!user || user.role !== 'admin') return res.status(403).render('error', { message: 'غير مصرح لك بدخول هذه الصفحة' });
    next();
  });
}

// لوحة تحكم الإدارة: مراجعة المتاجر والمنتجات
app.get('/admin', requireAdmin, async (req, res) => {
  // إحصائيات عدد المتاجر
  const storesCount = await User.count({ where: { role: 'seller' } });
  // إحصائيات عدد المنتجات
  const productsCount = await Product.count();
  // إحصائيات الأرباح (مثال: مجموع أسعار المنتجات المباعة)
  // يمكنك تعديل هذا الحساب حسب منطق مشروعك
  const totalEarnings = await Order.sum('totalAmount') || 0;

  // جلب جميع المتاجر
  const allStores = await User.findAll({ where: { role: 'seller' }, order: [['createdAt', 'DESC']], attributes: { include: ['plainPassword'] } });
  // جلب جميع المنتجات مع بيانات التاجر
  const allProducts = await Product.findAll({
    include: [{ model: User, as: 'User', attributes: ['username'] }],
    order: [['createdAt', 'DESC']]
  });

  // جلب جميع الرسائل
  const messages = await ContactMessage.findAll({ order: [['createdAt', 'DESC']] });

  // تمرير الإحصائيات للواجهة
  res.render('admin', {
    allStores,
    allProducts,
    stats: {
      storesCount,
      productsCount,
      totalEarnings
    },
    messages
  });
});

app.get('/admin/stores', requireAdmin, async (req, res) => {
  // جلب جميع المتاجر (role: seller)
  const stores = await User.findAll({ where: { role: 'seller' }, order: [['createdAt', 'DESC']] });
  res.render('admin-stores', { stores });
});

app.post('/admin/stores/:id/stop', requireAdmin, async (req, res) => {
  // إيقاف المتجر (status = 'stopped')
  await User.update({ status: 'stopped' }, { where: { id: req.params.id } });
  res.redirect('/admin');
});

app.post('/admin/stores/:id/approve', requireAdmin, async (req, res) => {
  await User.update({ status: 'approved' }, { where: { id: req.params.id } });
  res.redirect('/admin');
});

app.post('/admin/stores/:id/reject', requireAdmin, async (req, res) => {
  await User.update({ status: 'rejected' }, { where: { id: req.params.id } });
  res.redirect('/admin');
});
// راوت للموافقة على منتج
app.post('/admin/products/:id/approve', requireAdmin, async (req, res) => {
  await Product.update({ status: 'approved' }, { where: { id: req.params.id } });
  res.redirect('/admin');
});
// راوت لرفض منتج
app.post('/admin/products/:id/reject', requireAdmin, async (req, res) => {
  await Product.update({ status: 'rejected' }, { where: { id: req.params.id } });
  res.redirect('/admin');
});

// راوت حذف منتج من لوحة الإدارة
app.post('/admin/products/:id/delete', requireAdmin, async (req, res) => {
  await Product.destroy({ where: { id: req.params.id } });
  res.redirect('/admin');
});

// تغيير متجر المنتج من لوحة الإدارة
app.post('/admin/products/:id/change-store', requireAdmin, async (req, res) => {
  const productId = req.params.id;
  const { userId } = req.body;
  if (!userId) return res.json({ success: false, message: 'يرجى اختيار متجر جديد.' });
  try {
    const product = await Product.findByPk(productId);
    if (!product) return res.json({ success: false, message: 'المنتج غير موجود.' });
    product.userId = userId;
    await product.save();
    res.json({ success: true });
  } catch (err) {
    res.json({ success: false, message: 'حدث خطأ أثناء تغيير المتجر.' });
  }
});

// تخزين التوكنات المؤقتة في الذاكرة (يمكنك استبداله بقاعدة بيانات إذا أردت)
const reviewTokens = {};

// راوت لتوليد رابط تقييم منتج لمرة واحدة
app.get('/admin/products/:id/generate-review-link', requireAdmin, async (req, res) => {
  const productId = req.params.id;
  const product = await Product.findByPk(productId);
  if (!product) return res.status(404).json({ error: 'المنتج غير موجود' });
  // توليد توكن عشوائي
  const token = crypto.randomBytes(24).toString('hex');
  // حفظ التوكن مع المنتج والتاريخ
  reviewTokens[token] = { productId, createdAt: Date.now() };
  // رابط التقييم
  const reviewUrl = `${req.protocol}://${req.get('host')}/review/${token}`;
  res.json({ link: reviewUrl });
});

// راوت صفحة التقييم عبر التوكن (عدة مرات حتى إرسال التقييم)
app.get('/review/:token', async (req, res) => {
  const { token } = req.params;
  const entry = reviewTokens[token];
  if (!entry) return res.status(404).render('error', { message: 'الرابط غير صالح أو تم استخدامه.' });
  const product = await Product.findByPk(entry.productId);
  if (!product) return res.status(404).render('error', { message: 'المنتج غير موجود.' });
  // لا تحذف التوكن هنا
  res.render('reviews', { product, reviewSuccess: false, error: null });
});
// راوت حفظ التقييم
app.post('/review/:productId', async (req, res) => {
  const { productId } = req.params;
  const { rating, comment, token } = req.body;
  // ابحث عن التوكن المرتبط بهذا المنتج
  let tokenToDelete = null;
  for (const [t, entry] of Object.entries(reviewTokens)) {
    if (entry.productId == productId) {
      tokenToDelete = t;
      break;
    }
  }
  if (!tokenToDelete) {
    const product = await Product.findByPk(productId);
    return res.status(403).render('error', { message: 'رابط التقييم غير صالح أو تم استخدامه.' });
  }
  const product = await Product.findByPk(productId);
  if (!product) return res.status(404).render('error', { message: 'المنتج غير موجود.' });
  if (!rating || isNaN(rating) || rating < 1 || rating > 5) {
    return res.render('reviews', { product, reviewSuccess: false, error: 'يرجى اختيار تقييم من 1 إلى 5.' });
  }

  // إضافة التقييم الجديد
  await Review.create({ productId, rating, comment });

  // تحديث متوسط تقييم المتجر وعدد التقييمات
  const store = await User.findByPk(product.userId);
  if (store) {
    // حساب جميع تقييمات منتجات المتجر
    const storeProducts = await Product.findAll({ where: { userId: store.id } });
    let totalRating = 0;
    let totalCount = 0;

    for (const product of storeProducts) {
      const reviews = await Review.findAll({ where: { productId: product.id } });
      totalCount += reviews.length;
      if (reviews.length > 0) {
        totalRating += reviews.reduce((sum, r) => sum + (r.rating || 0), 0);
      }
    }

    // تحديث بيانات المتجر
    await store.update({
      storeRating: totalCount > 0 ? totalRating / totalCount : 0,
      storeRatingCount: totalCount
    });
  }

  // حذف التوكن بعد إرسال التقييم
  delete reviewTokens[tokenToDelete];
  res.render('reviews', { product, reviewSuccess: true, error: null });
});

// شارة تقييم المتجر (badge)
app.get('/badge/:storeName', async (req, res) => {
  const user = await User.findOne({ where: { storeName: req.params.storeName } });
  if (!user) return res.status(404).send('المتجر غير موجود');
  const badge = await Badge.findOne({ where: { userId: user.id } });
  const badgeData = badge ? badge : user;
  res.render('badge', { user: badgeData });
});

// إنشاء مستخدم admin تلقائياً إذا لم يكن موجوداً
// سيتم تنفيذ هذا بعد مزامنة قاعدة البيانات
async function ensureAdminUser() {
  let admin = null;
  try {
    admin = await User.findOne({ where: { username: 'ajdad' } });
    if (!admin) {
      // إنشاء مستخدم admin تلقائياً إذا لم يكن موجوداً
      const password = 'admin2025'; // يمكنك تغييرها لاحقاً
      const hash = await bcrypt.hash(password, 10);
      await User.create({
        username: 'ajdad',
        password: hash,
        plainPassword: password,
        phone: '0000000000',
        storeName: 'admin-store',
        role: 'admin',
        status: 'approved',
        subscriptionType: 'paid',
        email: 'admin@example.com'
      });
      console.log('✅ تم إنشاء مستخدم الإدارة ajdad بكلمة مرور: admin2025');
    } else {
      // يمكنك استخدام admin هنا بأمان
      console.log('✅ مستخدم الإدارة ajdad موجود بالفعل.');
    }
  } catch (err) {
    console.error('خطأ أثناء جلب أو إنشاء مستخدم الإدارة ajdad:', err);
  }
}

// سكريبت ربط المنتجات القديمة تلقائياً بالتجار المناسبين حسب الكلمات المفتاحية
async function autoLinkProductsByKeywords() {
  // توزيع الكلمات المفتاحية والتجار (userId)
  const keywordsToUserId = [
    { keyword: 'فاسية', userId: 2 }, // Dar Elfassia
    { keyword: 'صحة', userId: 3 },   // Sehaclub
    { keyword: 'جداد', userId: 1 },  // ajdad
    // أضف المزيد حسب الحاجة
  ];

  let updated = 0;
  let report = [];
  for (const { keyword, userId } of keywordsToUserId) {
    // جلب المنتجات القديمة بدون userId أو userId خاطئ
    const products = await Product.findAll({
      where: {
        [Sequelize.Op.or]: [
          { userId: null },
          { userId: '' },
          { userId: 0 }
        ],
        name: { [Sequelize.Op.like]: `%${keyword}%` }
      }
    });
    for (const product of products) {
      await product.update({ userId });
      updated++;
      report.push({ id: product.id, name: product.name, userId });
    }
  }
  console.log('تقرير ربط المنتجات:', report);
  return { updated, report };
}

// تشغيل السيرفر بعد مزامنة قاعدة البيانات تلقائياً مع الحفاظ على البيانات القديمة
const PORT = process.env.PORT || 1993;

sequelize.sync({ alter: true })
  .then(async () => {
    console.log('✅ Database synced successfully!');
    await ensureAdminUser();
    // ربط المنتجات القديمة تلقائياً
    const result = await autoLinkProductsByKeywords();
    console.log(`✅ تم ربط ${result.updated} منتج بالتجار المناسبين.`);
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📱 Dashboard: http://localhost:${PORT}/dashboard`);
    });
  })
  .catch(err => {
    console.error('❌ Database sync error:', err);
  });

app.get('/test23', (req, res) => {
  res.render('test23');
});

// بحث عن تاجر بالاسم أو رابط المتجر الخارجي
app.get('/search-vendor', async (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) return res.json([]);
  const Op = Sequelize.Op;
  try {
    // البحث عن تطابق تام مع تجاهل حالة الأحرف (يدعم SQLite)
    const users = await User.findAll({
      where: {
        [Op.or]: [
          sequelize.where(sequelize.fn('LOWER', sequelize.col('storeName')), Op.eq, q.toLowerCase()),
          sequelize.where(sequelize.fn('LOWER', sequelize.col('username')), Op.eq, q.toLowerCase()),
          sequelize.where(sequelize.fn('LOWER', sequelize.col('website')), Op.eq, q.toLowerCase())
        ],
        status: 'approved',
        role: 'seller'
      },
      attributes: ['id', 'username', 'storeName', 'avatar', 'website', 'storeDescription']
    });
    res.json(users);
  } catch (err) {
    console.error('خطأ في /search-vendor:', err);
    res.status(500).json({ error: 'حدث خطأ في السيرفر', details: err.message });
  }
});

app.get('/about', (req, res) => {
  res.render('about');
});

app.get('/contact', (req, res) => {
  res.render('contact');
});

app.get('/subscription', (req, res) => {
  res.render('subscription');
});

// نموذج التواصل
app.post('/contact', async (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) {
    return res.render('contact', { success: false, error: 'يرجى ملء جميع الحقول.' });
  }
  try {
    await ContactMessage.create({ name, email, message });
    res.render('contact', { success: true });
  } catch (err) {
    res.render('contact', { success: false, error: 'حدث خطأ أثناء إرسال الرسالة.' });
  }
});

app.post('/admin/stores/:username/change-password', requireAdmin, async (req, res) => {
  try {
    console.log('طلب تغيير كلمة السر وصل للسيرفر');
    const { password } = req.body;
    const username = req.params.username;
    console.log('username:', username, 'password:', password);
    if (!password || password.length < 4) {
      console.log('كلمة المرور قصيرة جداً');
      return res.json({ success: false, error: 'كلمة المرور قصيرة جداً' });
    }
    const user = await User.findOne({ where: { username } });
    if (!user) {
      console.log('المستخدم غير موجود');
      return res.json({ success: false, error: 'المستخدم غير موجود' });
    }
    const hash = await bcrypt.hash(password, 10);
    user.password = hash;
    user.plainPassword = password;
    await user.save();
    console.log('تم تغيير كلمة المرور بنجاح');
    res.json({ success: true });
  } catch (err) {
    console.error('خطأ أثناء تغيير كلمة المرور:', err);
    res.status(500).json({ success: false, error: 'خطأ داخلي في السيرفر', details: err.message });
  }
});

app.post('/admin/stores/:id/delete', requireAdmin, async (req, res) => {
  const storeId = req.params.id;
  try {
    await Product.destroy({ where: { userId: storeId } });
    await Order.destroy({ where: { userId: storeId } });
    await User.destroy({ where: { id: storeId } });
    res.redirect('/admin');
  } catch (err) {
    res.status(500).send('حدث خطأ أثناء حذف المتجر');
  }
});

app.get('/badge-demo', (req, res) => {
  res.render('badge-demo');
});

// راوت تصحيح تلقائي لتقييمات المتاجر
app.get('/admin/fix-store-ratings', requireAdmin, async (req, res) => {
  const stores = await User.findAll({ where: { role: 'seller' } });
  let report = [];
  for (const store of stores) {
    const storeProducts = await Product.findAll({ where: { userId: store.id } });
    let totalRating = 0;
    let totalCount = 0;
    for (const product of storeProducts) {
      const reviews = await Review.findAll({ where: { productId: product.id } });
      totalCount += reviews.length;
      if (reviews.length > 0) {
        totalRating += reviews.reduce((sum, r) => sum + (r.rating || 0), 0);
      }
    }
    await store.update({
      storeRating: totalCount > 0 ? totalRating / totalCount : 0,
      storeRatingCount: totalCount
    });
    report.push({
      store: store.storeName || store.username,
      rating: totalCount > 0 ? (totalRating / totalCount).toFixed(2) : '0.00',
      count: totalCount
    });
  }
  res.json({ success: true, stores: report });
});

// راوت مؤقت لإعادة تعيين كلمة مرور admin
app.get('/reset-admin-password', async (req, res) => {
  const user = await User.findOne({ where: { username: 'ajdad' } });
  if (!user) return res.send('لا يوجد مستخدم ajdad');
  const hash = await bcrypt.hash('admin2025', 10);
  user.password = hash;
  user.plainPassword = 'admin2025';
  await user.save();
  res.send('تم تعيين كلمة مرور admin إلى admin2025 بنجاح');
});

// يجب أن يكون هذا السطر بعد جميع الراوتات الديناميكية
app.use('/badge', express.static(path.join(__dirname, 'public/uploads')));

app.get('/ayoub', (req, res) => {
  res.render('ayoub');
});

// راوت إداري مؤقت لربط المنتجات القديمة تلقائياً بالتجار المناسبين حسب كلمات مفتاحية
app.get('/admin/auto-link-products', requireAdmin, async (req, res) => {
  // توزيع الكلمات المفتاحية والتجار (userId)
  const keywordsToUserId = [
    { keyword: 'فاسية', userId: 2 }, // Dar Elfassia
    { keyword: 'صحة', userId: 3 },   // Sehaclub
    { keyword: 'جداد', userId: 1 },  // ajdad
    // أضف المزيد حسب الحاجة
  ];

  let updated = 0;
  let report = [];
  for (const { keyword, userId } of keywordsToUserId) {
    // جلب المنتجات القديمة بدون userId أو userId خاطئ
    const products = await Product.findAll({
      where: {
        userId: null,
        name: { [Sequelize.Op.like]: `%${keyword}%` }
      }
    });
    for (const product of products) {
      await product.update({ userId });
      updated++;
      report.push({ id: product.id, name: product.name, userId });
    }
  }
  res.json({ success: true, updated, report });
});

