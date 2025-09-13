const express = require('express');
const { User } = require('./models');

const app = express();

app.get('/login', async (req, res) => {
  try {
    const username = req.query.username || 'ajdad';
    // محاولة جلب المستخدم
    const user = await User.findOne({ where: { username } });
    if (!user) {
      return res.status(404).json({ message: 'المستخدم غير موجود' });
    }
    // مثال: رد بعض البيانات (ما تعطيش كلمة السر)
    res.json({
      username: user.username,
      email: user.email,
      storeName: user.storeName
    });
  } catch (err) {
    // إذا وقع أي خطأ في قاعدة البيانات
    console.error('Database query error:', err);
    // سيرفر ما يطيحش، نرسل رسالة مفهومة
    res.status(500).json({ message: 'حدث خطأ داخلي في السيرفر، حاول مرة أخرى لاحقاً.' });
  }
});

const PORT = process.env.PORT || 1993;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
