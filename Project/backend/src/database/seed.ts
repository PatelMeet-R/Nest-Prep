import { User } from 'src/modules/auth/entities/user.entity';
import { DataSource } from 'typeorm';
import { seedUsers } from './seeds/super-admin.seed';
import 'dotenv/config';

const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  entities: [User],
  synchronize: true,
});

async function runSeed() {
  await AppDataSource.initialize();
  await seedUsers(AppDataSource);
  await AppDataSource.destroy();
}
runSeed();
