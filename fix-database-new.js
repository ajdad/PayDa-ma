ssh-keygen -f ~/.ssh/known_hosts -R 31.97.159.26require('dotenv').config();
const { Sequelize, DataTypes } = require('sequelize');
const fs = require('fs');
const path = require('path');

const sequelize = new Sequelize({ 
  dialect: 'sqlite', 
  storage: 'database.sqlite',
  logging: false,
  define: {
    charset: 'utf8',
    collate: 'utf8_general_ci'
  }
});

// Define the User model
const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  username: { 
    type: DataTypes.STRING, 
    unique: true, 
    allowNull: false 
  },
  password: { 
    type: DataTypes.STRING, 
    allowNull: false 
  },
  plainPassword: { 
    type: DataTypes.STRING,
    allowNull: true 
  },
  storeName: { 
    type: DataTypes.STRING,
    allowNull: true 
  },
  phone: { 
    type: DataTypes.STRING,
    allowNull: true 
  },
  email: { 
    type: DataTypes.STRING,
    allowNull: true 
  },
  facebook: { 
    type: DataTypes.STRING,
    allowNull: true 
  },
  instagram: { 
    type: DataTypes.STRING,
    allowNull: true 
  },
  whatsapp: { 
    type: DataTypes.STRING,
    allowNull: true 
  },
  website: { 
    type: DataTypes.STRING,
    allowNull: true 
  },
  avatar: { 
    type: DataTypes.STRING,
    allowNull: true 
  },
  cover: { 
    type: DataTypes.STRING,
    allowNull: true 
  },
  storeDescription: { 
    type: DataTypes.TEXT,
    allowNull: true 
  },
  role: { 
    type: DataTypes.STRING, 
    defaultValue: 'seller'
  },
  status: { 
    type: DataTypes.STRING, 
    defaultValue: 'pending'
  },
  subscriptionType: { 
    type: DataTypes.STRING, 
    defaultValue: 'paid'
  },
  storeRating: { 
    type: DataTypes.FLOAT, 
    defaultValue: 0
  },
  storeRatingCount: { 
    type: DataTypes.INTEGER, 
    defaultValue: 0
  }
}, {
  tableName: 'Users',
  timestamps: true
});

async function syncDatabase() {
  try {
    // Test the connection
    await sequelize.authenticate();
    console.log('Database connection established successfully.');

    // Drop the existing table
    await sequelize.query('DROP TABLE IF EXISTS Users;');
    console.log('Dropped existing Users table.');

    // Create table with new schema
    await sequelize.sync({ force: true });
    console.log('Created new Users table with updated schema.');

    // Create default admin user
    await User.create({
      username: 'ajdad',
      password: '$2a$10$default_hash',
      role: 'admin',
      status: 'approved',
      storeName: 'Admin Store'
    });
    console.log('Created default admin user.');

    console.log('Database sync completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Error during database operations:', error);
    process.exit(1);
  }
}

syncDatabase();
