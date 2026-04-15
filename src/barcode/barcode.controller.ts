import { Controller, Post, Body, UseGuards, Req } from '@nestjs/common';
import { JwtGuard } from 'src/auth/guards/jwt.guard';
import { BarcodeService } from './barcode.service';

@UseGuards(JwtGuard)
@Controller('barcode')
export class BarcodeController {
  constructor(private readonly barcodeService: BarcodeService) {}

  @Post('scan')
  async scan(@Req() req: any, @Body() body: { value: string }) {
    const userId = req.user.userId;

    return this.barcodeService.handleScan(userId, body.value);
  }
}