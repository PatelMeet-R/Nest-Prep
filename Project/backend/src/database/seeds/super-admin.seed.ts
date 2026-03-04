import { ConflictException } from '@nestjs/common';
import { hash } from 'bcrypt';
import { ERRORMESSAGE } from 'src/common/constants/error.message';
import { User, UserRole } from 'src/modules/auth/entities/user.entity';
import { DataSource } from 'typeorm';

export async function seedUsers(dataSource: DataSource) {
  const userRepo = dataSource.getRepository(User);
  const existingSuperAdmin = await userRepo.findOne({
    where: {
      email: 'meet333110@gmail.com',
    },
  });
  if (existingSuperAdmin) {
    throw new ConflictException(ERRORMESSAGE.EmailExist);
  }
  const hashedPassword = await hash('admin123', 10);

  const superAdmin = userRepo.create({
    email: 'meet333110@gmail.com',
    password: hashedPassword,
    role: UserRole.SUPER_ADMIN,
  });
  await userRepo.save(superAdmin);
  console.log(
    '--------------------------------------------------------------------------------admin seeded successfully------------------------------------------------------------------------------------------------------------',
  );
}
