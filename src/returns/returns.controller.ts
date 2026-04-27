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

  // Create a new return. Non-admin users create pending returns, while admins create approved returns.
  @Post()
  create(@Body() dto: CreateReturnDto, @Req() req: any) {
    return this.service.createReturn(dto, req.user);
  }

  // Retrieve all returns with optional search, sorting, and pagination. Accessible by admin users only.
  @Roles('admin')
  @Get()
  findAll() {
    return this.service.getAllReturns();
  }

  // Retrieve all items associated with a specific return. Accessible by admin users only.
  @Roles('admin')
  @Get(':id/items')
  findItems(@Param('id') id: number) {
    return this.service.getReturnItems(Number(id));
  }

  // Retrieve all transactions associated with a specific return. Accessible by admin users only.
  @Roles('admin')
  @Get(':id/transactions')
  getTransactions(@Param('id') id: number) {
    return this.service.getReturnTransactions(Number(id));
  }

  // Approve a pending return and apply stock updates. Accessible by admin users only.
  @Roles('admin')
  @Patch(':id/approve')
  approve(@Param('id') id: number) {
    return this.service.approveReturn(Number(id));
  }

  // Delete a return and its associated items. Accessible by admin users only.
  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') id: number) {
    return this.service.deleteReturn(Number(id));
  }
}