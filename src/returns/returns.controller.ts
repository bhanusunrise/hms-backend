import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
  Req,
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

  // 🔥 CREATE RETURN (any logged-in user)
  @Post()
  create(@Body() dto: CreateReturnDto, @Req() req: any) {
    return this.service.createReturn(dto, req.user.id);
  }

  // 🔥 VIEW RETURNS (admin only)
  @Roles('admin')
  @Get()
  findAll() {
    return this.service.getAllReturns();
  }

  // 🔥 VIEW RETURN ITEMS (admin only)
  @Roles('admin')
  @Get(':id/items')
  findItems(@Param('id') id: number) {
    return this.service.getReturnItems(Number(id));
  }
}