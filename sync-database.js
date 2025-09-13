require('dotenv').config();
const { Sequelize, DataTypes } = require('sequelize');

const sequelize = new Sequelize({ 
  dialect: 'sqlite', 
  storage: 'database.sqlite',
  logging: console.log 
});

// Define the User model to match our main application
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
  role: { type: DataTypes.STRING, defaultValue: 'seller' },
  status: { type: DataTypes.STRING, defaultValue: 'pending' },
  subscriptionType: { type: DataTypes.STRING, defaultValue: 'paid' },
  storeRating: { type: DataTypes.FLOAT, defaultValue: 0 },
  storeRatingCount: { type: DataTypes.INTEGER, defaultValue: 0 }
});

async function syncDatabase() {
  try {
    // Force sync with logging
    await sequelize.sync({ alter: true });
    console.log('Database synced successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error syncing database:', error);
    process.exit(1);
  }
}

syncDatabase();
