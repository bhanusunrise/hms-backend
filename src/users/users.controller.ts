import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  UseInterceptors,
  UploadedFile,
  Res,
  UseGuards,
  Req,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UsersService } from './users.service';
import { AuthService } from '../auth/auth.service'; // Kept for planned token-flow consolidation.
import { JwtGuard } from 'src/auth/guards/jwt.guard';
import { Public } from 'src/auth/decorators/public.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';

@UseGuards(JwtGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(
    private usersService: UsersService,
    // private authService: AuthService, // Reserved for controller-level auth orchestration if needed.
  ) {}

  @Roles('admin')
  @Post()
  create(@Body() body: any) {
    return this.usersService.createUser(body);
  }

  @Get('me')
  @UseGuards(JwtGuard)
  async getMe(@Req() req: any) {
    const userId = Number(req.user?.userId);

    const user = await this.usersService.findById(userId);

    return user;
  }

  // Step 1 of login: validate credentials and send OTP.
  @Public()
  @Post('login')
  login(@Body() body: { email: string; password: string }) {
    return this.usersService.login(body.email, body.password);
  }

  @Public()
  @Post('verify-login-otp')
  async verifyLoginOtp(
    @Body() body: { email: string; otp: string },
    @Res() res: any,
  ) {
    const result = await this.usersService.verifyLoginOtp(body.email, body.otp);

    // set cookie
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: '/auth/refresh',
    });

    return res.json({
      message: result.message,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken, // Exposed so web clients can keep non-cookie session state if needed.
      user: result.user,
    });
  }

  // PASSWORD RESET FLOW
  @Public()
  @Post('request-password-reset')
  requestReset(@Body() body: { email: string }) {
    return this.usersService.requestPasswordReset(body.email);
  }

  @Public()
  @Post('verify-otp')
  verifyOtp(@Body() body: { email: string; otp: string }) {
    return this.usersService.verifyOtp(body.email, body.otp);
  }

  @Public()
  @Post('reset-password')
  resetPassword(@Body() body: { email: string; newPassword: string }) {
    return this.usersService.resetPassword(body.email, body.newPassword);
  }

  // UPLOAD PROFILE PICTURE
  @Post(':id/upload-profile-picture')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
          return cb(new Error('Only image files are allowed'), false);
        }
        cb(null, true);
      },
    }),
  )
  uploadProfilePicture(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.usersService.uploadProfilePicture(Number(id), file);
  }

  @Roles('admin')
  @Get()
  findAll() {
    return this.usersService.getUsers();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.getUserById(Number(id));
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.usersService.updateUser(Number(id), body);
  }

  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.usersService.deleteUser(Number(id));
  }

  @Put('profile')
  updateProfile(@Req() req: any, @Body() body: { name?: string }) {
    console.log(req.user); // DEBUG
    return this.usersService.updateProfile(req.user.id, body);
  }
}
