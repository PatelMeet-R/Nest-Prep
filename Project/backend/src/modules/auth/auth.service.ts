import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { InjectRepository } from '@nestjs/typeorm';
import { User, UserRole } from './entities/user.entity';
import { MoreThan, Repository } from 'typeorm';
import { RegisterDto } from './dto/register.dto';
import { compare, genSalt, hash } from 'bcrypt';
import { ERRORMESSAGE } from 'src/common/constants/error.message';
import { SUCCESSMSG } from 'src/common/constants/success.message';
import { LoginDto } from './dto/login.dto';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { MailService } from 'src/core/mail/mail.service';
import { ForgetPassMailReq } from './dto/forgetPassword.dto';
import { error } from 'console';
import { ResetPasswordDto } from './dto/resetPassword.dto';

@Injectable()
export class AuthService {
  private getAppUrl: string;
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private mailService: MailService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {
    this.getAppUrl = this.configService.get<string>('GETAPPURL')!;
  }

  async register(registerDto: RegisterDto) {
    const existingUser = await this.usersRepository.findOne({
      where: {
        email: registerDto.email,
      },
    });
    if (existingUser) {
      throw new ConflictException(ERRORMESSAGE.EmailExist);
    }
    const hashedPassword = await this.hashPassword(registerDto.password);
    const newlyCreatedUser = this.usersRepository.create({
      email: registerDto.email,
      password: hashedPassword,
      role: UserRole.STUDENT,
    });
    const savedUser = await this.usersRepository.save(newlyCreatedUser);
    const { password: _, ...result } = savedUser;
    return {
      user: result,
      message: SUCCESSMSG.SIGNUP_SUCCESS,
    };
  }

  async login(loginDto: LoginDto) {
    const user = await this.usersRepository.findOne({
      where: { email: loginDto.email },
    });
    if (
      !user ||
      !(await this.isPasswordValid(loginDto.password, user.password))
    ) {
      throw new UnauthorizedException(ERRORMESSAGE.USERNOTEXIST);
    }
    // generate the tokens
    const tokens = this.generateToken(user);
    const { password, ...result } = user;
    return {
      user: result,
      ...tokens,
    };
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = this.verifyRefreshToken(refreshToken);
      const user = await this.usersRepository.findOne({
        where: { id: payload.sub },
      });
      if (!user) {
        throw new UnauthorizedException(ERRORMESSAGE.INVALIDTOKEN);
      }
      const accessToken = this.generateAccessToken(user);
      return { accessToken };
    } catch (e) {
      throw new UnauthorizedException(ERRORMESSAGE.INVALIDTOKEN);
    }
  }

  // find the current user by id
  async getUserById(userId: number) {
    const user = await this.usersRepository.findOne({
      where: {
        id: userId,
      },
    });
    if (!user) {
      throw new UnauthorizedException(ERRORMESSAGE.USERNOTEXIST);
    }
    const { password, ...result } = user;
    return { result, user };
  }
  // send the mail with token for verify purpose
  async sendVerifyEmailLink(user: User) {
    try {
      const token = this.generateEmailVerificationToken(user);

      const verifyUrl = `${this.getAppUrl}/auth/verify-email?token=${token}`;

      await this.mailService.sendVerificationEmail(user.email, verifyUrl);
      return { message: 'Verification email sent successfully' };
    } catch (e) {
      throw new InternalServerErrorException(
        'mail server not working at time ! verify after few minutes',
      );
    }
  }
  // validate the email user
  async verifyEmail(token: string) {
    try {
      const payload = this.verifyEmailToken(token);

      const user = await this.usersRepository.findOne({
        where: { id: payload.sub },
      });
      if (!user) {
        throw new BadRequestException(ERRORMESSAGE.INVALIDTOKEN);
      }
      if (user.isEmailVerified) {
        return {
          message: SUCCESSMSG.VERIFIEDEMAIL,
        };
      }
      user.isEmailVerified = true;
      await this.usersRepository.save(user);
      return {
        message: SUCCESSMSG.VERIFIEDSUCCESSEMAIL,
      };
    } catch (e) {
      throw new BadRequestException(ERRORMESSAGE.INVALIDTOKEN);
    }
  }

  async forgetPassword(forgetPassMailReq: ForgetPassMailReq) {
    try {
      const user = await this.usersRepository.findOne({
        where: { email: forgetPassMailReq.email },
      });
      if (!user) {
        throw new UnauthorizedException(ERRORMESSAGE.IFEXISTTHENSENDMAIL);
      }
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto
        .createHash('sha256')
        .update(rawToken)
        .digest('hex');

      user.resetPasswordToken = tokenHash;
      user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); //15min
      await this.usersRepository.save(user);
      const resetUrl = `${this.getAppUrl}/auth/reset-password?token=${rawToken}`;
      await this.mailService.sendResetPassword(user.email, resetUrl);
      return {
        message: SUCCESSMSG.IFEXISTTHENSENDMAIL,
      };
    } catch (e) {
      throw new InternalServerErrorException(ERRORMESSAGE.SERVERERR);
    }
  }

  async resetPassword(token: string, resetPasswordDto: ResetPasswordDto) {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const user = await this.usersRepository.findOne({
      where: {
        resetPasswordToken: tokenHash,
        resetPasswordExpires: MoreThan(new Date()),
        // used greater than because expiry must be in future
      },
    });
    if (!user) {
      throw new BadRequestException(ERRORMESSAGE.INVALIDTOKEN);
    }
    const newPasswordHash = await this.hashPassword(resetPasswordDto.password);
    user.password = newPasswordHash;
    user.resetPasswordExpires = null;
    user.resetPasswordToken = null;
    await this.usersRepository.save(user);
    return {
      message: SUCCESSMSG.RESETPASSMSG,
    };
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = await genSalt(10);
    const hashPass = await hash(password, salt);
    return hashPass;
  }

  private async isPasswordValid(dbPass, userPass): Promise<boolean> {
    const result = await compare(dbPass, userPass);
    return result;
  }

  private generateEmailVerificationToken(user: User): string {
    return this.jwtService.sign(
      { sub: user.id },

      {
        secret: this.configService.get<string>('JWT_EMAIL_SECRET'),
        expiresIn: '10m',
      },
    );
  }

  private verifyEmailToken(token) {
    return this.jwtService.verify<{ sub: number }>(token, {
      secret: this.configService.get('JWT_EMAIL_SECRET'),
    });
  }

  private generateToken(user: User) {
    return {
      accessToken: this.generateAccessToken(user),
      refreshToken: this.generateRefreshToken(user),
    };
  }

  private generateAccessToken(user: User): string {
    // --> email ,sub(id),role--> RBAC

    const payload: genAccessJwtPayload = {
      email: user.email,
      sub: user.id,
      role: user.role,
    };
    return this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_ACCESS_SECRET'),
      expiresIn: this.configService.get('JWT_ACCESS_EXPIRES'),
    });
  }

  private generateRefreshToken(user: User): string {
    const payload = {
      sub: user.id,
    };
    return this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_REFRESH_SECRET'),
      expiresIn: this.configService.get('JWT_REFRESH_EXPIRES'),
    });
  }

  private verifyRefreshToken(refreshToken: string) {
    return this.jwtService.verify<{ sub: number }>(refreshToken, {
      secret: this.configService.get('JWT_REFRESH_SECRET')!,
    });
  }
}

interface genAccessJwtPayload {
  email: string;
  sub: number;
  role: UserRole;
}
