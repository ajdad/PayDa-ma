reqconst sequelize = new Sequelize({ 
  dialect: 'sqlite', 
  storage: 'database.sqlite',
  logging: false,
  define: {
    charset: 'utf8',
    collate: 'utf8_general_ci'
  }
});'dotenv').config();
const { Sequelize, DataTypes } = require('sequelize');

const sequelize = new Sequelize({ 
  dialect: 'sqlite', 
  storage: 'database.sqlite',
  logging: console.log
});

// Define the User model with all required fields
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
});

async function syncDatabase() {
  try {
    // Test the connection first
    await sequelize.authenticate();
    console.log('Database connection has been established successfully.');

    // Sync without force to preserve data
    console.log('Starting database sync...');
    await sequelize.sync({ alter: true });
    console.log('Database synced successfully');

    // Create admin user if it doesn't exist
    const adminUser = await User.findOne({ where: { username: 'ajdad' } });
    if (!adminUser) {
      console.log('Creating admin user...');
      await User.create({
        username: 'ajdad',
        password: '$2a$10$default_hash', // This should be properly hashed in production
        role: 'admin',
        status: 'approved',
        storeName: 'Admin Store'
      });
      console.log('Admin user created successfully');
    }

    console.log('All operations completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error during database operations:', error);
    process.exit(1);
  }
}

syncDatabase();
