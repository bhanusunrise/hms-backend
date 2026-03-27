import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Param,
  Put,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { UnitsService } from './units.service';
import { JwtGuard } from 'src/auth/guards/jwt.guard';

@UseGuards(JwtGuard)
@Controller('units')
export class UnitsController {
  constructor(private unitsService: UnitsService) {}

  // 🔹 CREATE
  @Post()
  create(@Body() body: any) {
    return this.unitsService.createUnit(body);
  }

  // 🔹 FETCH (list with filters)
  @Get()
  fetch(@Query() query: any) {
    return this.unitsService.fetchUnits(query);
  }

  // 🔹 GET ONE
  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.unitsService.getUnitById(Number(id));
  }

  // 🔹 UPDATE
  @Put(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.unitsService.updateUnit(Number(id), body);
  }

  // 🔹 DELETE
  @Delete()
  delete(@Body() body: any) {
    return this.unitsService.deleteUnit(body);
  }
}