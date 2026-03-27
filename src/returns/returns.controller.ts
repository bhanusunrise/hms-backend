import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ReturnsService } from './returns.service';
import { CreateReturnDto } from './dto/create-return.dto/create-return.dto';
import { JwtGuard } from 'src/auth/guards/jwt.guard';

@UseGuards(JwtGuard)
@Controller('returns')
export class ReturnsController {
  constructor(private readonly service: ReturnsService) {}

  @Post()
  create(@Body() dto: CreateReturnDto) {
    return this.service.createReturn(dto);
  }

  @Get()
  findAll() {
    return this.service.getAllReturns();
  }

  @Get(':id/items')
  findItems(@Param('id') id: number) {
    return this.service.getReturnItems(Number(id));
  }
}