const { Sequelize, DataTypes } = require('sequelize');
const sequelize = new Sequelize({ dialect: 'sqlite', storage: 'database.sqlite' });
const User = sequelize.define('User', { storeName: DataTypes.STRING });
(async () => {
  await sequelize.authenticate();
  const user = await User.findOne({ where: { storeName: 'waffer' } });
  console.log(user ? user.toJSON() : 'Not found');
})();
