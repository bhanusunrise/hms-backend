import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { JwtGuard } from 'src/auth/guards/jwt.guard';

@UseGuards(JwtGuard)
@Controller('inventory')
export class InventoryController {
  constructor(private readonly service: InventoryService) {}

  @Post('add')
  add(
    @Body() body: { item_id: number; location_id: number; quantity: number },
  ) {
    return this.service.upsert(body.item_id, body.location_id, body.quantity);
  }

  @Post('reduce')
  reduce(
    @Body() body: { item_id: number; location_id: number; quantity: number },
  ) {
    return this.service.reduce(body.item_id, body.location_id, body.quantity);
  }

  @Get()
  findAll() {
    return this.service.findAll();
  }
}
