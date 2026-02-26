import {
  Injectable,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';

// import { PrismaClient } from 'generated/prisma/client';

import { PrismaClient } from '@prisma/client';
// import pkg from '@prisma/client';
// const { PrismaClient } = pkg;

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit() {
    await this.$connect();
  }
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
