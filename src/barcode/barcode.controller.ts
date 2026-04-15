import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  Get,
  Delete,
} from '@nestjs/common';
import { JwtGuard } from 'src/auth/guards/jwt.guard';
import { BarcodeService } from './barcode.service';

@UseGuards(JwtGuard)
@Controller('barcode')
export class BarcodeController {
  constructor(private readonly barcodeService: BarcodeService) {}

  // 🔹 MOBILE → SEND SCAN
  @Post('scan')
  async scan(@Req() req: any, @Body() body: { value: string }) {
    const userId = req.user.userId;
    return this.barcodeService.handleScan(userId, body.value);
  }

  // 🔥 FRONTEND → GET LATEST SCAN
  @Get('latest')
  async getLatest(@Req() req: any) {
    const userId = req.user.userId;
    const value = this.barcodeService.getLatest(userId);

    return {
      value,
    };
  }

  // 🔥 OPTIONAL → CLEAR AFTER USE
  @Delete('clear')
  async clear(@Req() req: any) {
    const userId = req.user.userId;
    this.barcodeService.clear(userId);

    return { success: true };
  }
}