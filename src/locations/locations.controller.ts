import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { LocationsService } from './locations.service';
import { JwtGuard } from 'src/auth/guards/jwt.guard';

@UseGuards(JwtGuard)
@Controller('locations')
export class LocationsController {
  constructor(private readonly service: LocationsService) {}

  @Post()
  create(@Body() body: { name: string; description?: string }) {
    return this.service.create(body.name, body.description);
  }

  @Get()
  findAll() {
    return this.service.findAll();
  }
}