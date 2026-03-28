import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { LocationsService } from './locations.service';
import { JwtGuard } from 'src/auth/guards/jwt.guard';

@UseGuards(JwtGuard)
@Controller('locations')
export class LocationsController {
  constructor(private readonly service: LocationsService) {}

  // 🔹 CREATE
  @Post()
  create(@Body() body: { name: string; description?: string }) {
    return this.service.create(body.name, body.description);
  }

  // 🔹 FETCH ALL
  @Get()
  findAll(
    @Query('q') q?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('order_by') order_by?: string,
    @Query('order_dir') order_dir?: 'asc' | 'desc',
  ) {
    return this.service.findAll({
      q,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
      order_by,
      order_dir,
    });
  }

  // 🔹 GET ONE
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(Number(id));
  }

  // 🔹 UPDATE
  @Put(':id')
  update(
    @Param('id') id: string,
    @Body()
    body: { name?: string; description?: string | null },
  ) {
    return this.service.update(Number(id), body);
  }

  // 🔹 DELETE
  @Delete()
  delete(@Body() body: { id?: number; ids?: number[] }) {
    return this.service.delete(body);
  }
}