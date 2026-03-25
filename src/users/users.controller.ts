import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
} from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Post()
  create(@Body() body: any) {
    return this.usersService.createUser(body);
  }

  // 🔥 LOGIN (STEP 1)
  @Post('login')
  login(@Body() body: { email: string; password: string }) {
    return this.usersService.login(body.email, body.password);
  }

  // 🔥 VERIFY LOGIN OTP (STEP 2)
  @Post('verify-login-otp')
  verifyLoginOtp(@Body() body: { email: string; otp: string }) {
    return this.usersService.verifyLoginOtp(body.email, body.otp);
  }

  // 🔹 PASSWORD RESET FLOW
  @Post('request-password-reset')
  requestReset(@Body() body: { email: string }) {
    return this.usersService.requestPasswordReset(body.email);
  }

  @Post('verify-otp')
  verifyOtp(@Body() body: { email: string; otp: string }) {
    return this.usersService.verifyOtp(body.email, body.otp);
  }

  @Post('reset-password')
  resetPassword(
    @Body() body: { email: string; newPassword: string },
  ) {
    return this.usersService.resetPassword(
      body.email,
      body.newPassword,
    );
  }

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

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.usersService.deleteUser(Number(id));
  }
}