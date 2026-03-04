import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from 'src/core/guards/jwt.auth.guard';
import { CurrentUser } from 'src/core/decorators/current-user.decorator';
import { UserRole } from './entities/user.entity';
import { RolesGuard } from 'src/core/guards/roles-guard';
import { ForgetPassMailReq } from './dto/forgetPassword.dto';
import { ResetPasswordDto } from './dto/resetPassword.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}
  @Get('health')
  health() {
    return {
      message: ' auth controller working fine',
    };
  }

  @Post('register')
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Post('login')
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Post('refresh')
  refreshToken(@Body('refreshToken') refreshToken: string) {
    return this.authService.refreshToken(refreshToken);
  }

  @Post('send-verification-mail')
  @UseGuards(JwtAuthGuard)
  sendVerificationMail(@CurrentUser() user: any) {
    return this.authService.sendVerifyEmailLink(user);
  }

  @Get('verify-email')
  verifyEmail(@Query('token') token: string) {
    return this.authService.verifyEmail(token);
  }

  @Post('forget-Password')
  forgetPassword(@Body() forgetPassMailReq: ForgetPassMailReq) {
    return this.authService.forgetPassword(forgetPassMailReq);
  }
  @Post('reset-password')
  resetPassword(
    @Query('token') token: string,
    @Body() resetPasswordDto: ResetPasswordDto,
  ) {
    return this.authService.resetPassword(token, resetPasswordDto);
  }

  // protected Route
  @UseGuards(JwtAuthGuard)
  @Get('profile')
  getProfile(@CurrentUser() user: any) {
    return user;
  }

  // create hod,Professors
  // @Post('register-hod')
  // @Roles(UserRole.SUPER_ADMIN)
  // @UseGuards(JwtAuthGuard,RolesGuard)
  // registerHod(@Body() )

  // dto needed
}
