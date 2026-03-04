import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthService } from '../auth.service';
import { ConfigService } from '@nestjs/config';
import { ERRORMESSAGE } from 'src/common/constants/error.message';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private authService: AuthService,
    private readonly configService: ConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey:
        configService.get<string>('JWT_ACCESS_SECRET') ?? 'JWT_ACCESS_SECRET',
    });
  }

  async validate(payload: any) {
    try {
      const user = this.authService.getUserById(payload.sub);
      // already user's password is removed
      return {
        ...user,
        role: payload.role,
      };
    } catch (error) {
      throw new UnauthorizedException(ERRORMESSAGE.INVALIDTOKEN);
    }
  }
}
