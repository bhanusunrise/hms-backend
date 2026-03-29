import {
  Controller,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // 🔄 REFRESH
  @Post('refresh')
  async refresh(@Req() req: any, @Res() res: any) {
    const token = req.cookies?.refreshToken;

    if (!token) {
      throw new UnauthorizedException('No refresh token');
    }

    const { accessToken } = await this.authService.refreshToken(token);

    return res.json({ accessToken });
  }

  // 🚪 LOGOUT
  @Post('logout')
  async logout(@Req() req: any, @Res() res: any) {
    const token = req.cookies?.refreshToken;

    if (token) {
      await this.authService.logout(token);
    }

    res.clearCookie('refreshToken');

    return res.json({ message: 'Logged out successfully' });
  }

  @Post('verify-otp')
async verifyOtp(@Req() req: any, @Res() res: any) {
  const user = req.user; // however you get user

  const { accessToken, refreshToken } =
    await this.authService.loginAfterOtp(user);

  // 🔥 SET COOKIE HERE
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: false, // ⚠️ change to true in production (HTTPS)
    sameSite: 'lax', // or 'none' if different origin
    path: '/', // important
  });

  return res.json({ accessToken });
}
  
}