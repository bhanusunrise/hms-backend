import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
  Req,
  Delete,
  Patch,
} from '@nestjs/common';
import { ReturnsService } from './returns.service';
import { CreateReturnDto } from './dto/create-return.dto/create-return.dto';
import { JwtGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';

@UseGuards(JwtGuard, RolesGuard)
@Controller('returns')
export class ReturnsController {
  constructor(private readonly service: ReturnsService) {}

  // 🔹 CREATE RETURN (any user → pending if not admin)
  @Post()
  create(@Body() dto: CreateReturnDto, @Req() req: any) {
    return this.service.createReturn(dto, req.user);
  }

  // 🔹 GET ALL RETURNS (admin only)
  @Roles('admin')
  @Get()
  findAll() {
    return this.service.getAllReturns();
  }

  // 🔹 GET RETURN ITEMS (admin only)
  @Roles('admin')
  @Get(':id/items')
  findItems(@Param('id') id: number) {
    return this.service.getReturnItems(Number(id));
  }

  // 🔥 GET RETURN TRANSACTIONS (NEW)
  @Roles('admin')
  @Get(':id/transactions')
  getTransactions(@Param('id') id: number) {
    return this.service.getReturnTransactions(Number(id));
  }

  // 🔥 APPROVE RETURN (admin only)
  @Roles('admin')
  @Patch(':id/approve')
  approve(@Param('id') id: number) {
    return this.service.approveReturn(Number(id));
  }

  // 🔥 DELETE RETURN (admin only)
  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') id: number) {
    return this.service.deleteReturn(Number(id));
  }
}