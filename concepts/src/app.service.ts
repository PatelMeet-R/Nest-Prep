import { Injectable } from '@nestjs/common';


// decorator
// business logics of our Application
@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello Nest Journey!';
  }
}
