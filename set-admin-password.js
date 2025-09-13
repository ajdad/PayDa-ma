const { Sequelize, DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');
const sequelize = new Sequelize({ dialect: 'sqlite', storage: 'database.sqlite' });
const User = sequelize.define('User', {
  username: DataTypes.STRING,
  password: DataTypes.STRING,
  plainPassword: DataTypes.STRING,
  role: DataTypes.STRING
});

(async () => {
  const username = 'ajdad';
  const newPassword = 'admin1234'; // يمكنك تغييرها
  const hash = await bcrypt.hash(newPassword, 10);
  const user = await User.findOne({ where: { username, role: 'admin' } });
  if (user) {
    user.password = hash;
    user.plainPassword = newPassword;
    await user.save();
    console.log('تم تعيين كلمة سر جديدة بنجاح');
  } else {
    console.log('لم يتم العثور على مستخدم الإدارة');
  }
  process.exit(0);
})();