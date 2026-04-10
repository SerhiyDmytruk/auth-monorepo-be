import 'dotenv/config';
import { sequelize } from './utils/db.js';
import './models/User.js';
import './models/Token.js';

async function setup() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ force: true });

    console.log('Database schema created successfully');
  } finally {
    await sequelize.close();
  }
}

setup().catch(error => {
  console.error('Database setup failed');
  console.error(error);
  process.exit(1);
});
