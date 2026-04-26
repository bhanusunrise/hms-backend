import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { JwtGuard } from 'src/auth/guards/jwt.guard';

@UseGuards(JwtGuard)
@Controller('inventory')
export class InventoryController {
  constructor(private readonly service: InventoryService) {}

  /**
   * Add or update inventory quantity for a given item and location.
   * If a record already exists, the quantity is increased.
   */
  @Post('add')
  add(
    @Body() body: { item_id: number; location_id: number; quantity: number },
  ) {
    return this.service.upsert(
      body.item_id,
      body.location_id,
      body.quantity,
    );
  }

  /**
   * Reduce inventory quantity for a given item and location.
   * Throws an error if the available quantity is insufficient.
   */
  @Post('reduce')
  reduce(
    @Body() body: { item_id: number; location_id: number; quantity: number },
  ) {
    return this.service.reduce(
      body.item_id,
      body.location_id,
      body.quantity,
    );
  }

  /**
   * Retrieve inventory records with optional search, sorting, and pagination.
   * All query parameters are optional and default behavior remains unchanged.
   */
  @Get()
  findAll(
    @Query('q') q?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('order_by') orderBy?: string,
    @Query('order_dir') orderDir?: 'asc' | 'desc',
  ) {
    return this.service.findAll({
      q,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
      orderBy,
      orderDir,
    });
  }
}