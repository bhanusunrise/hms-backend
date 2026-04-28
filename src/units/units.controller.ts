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

  /**
   * Creates a new unit.
   */
  @Post()
  create(@Body() body: any) {
    return this.unitsService.createUnit(body);
  }

  /**
   * Retrieves units with optional search, sorting, and pagination.
   * If query parameters are not provided, default behavior is applied.
   */
  @Get()
  fetch(
    @Query('q') q?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('order_by') orderBy?: string,
    @Query('order_dir') orderDir?: 'asc' | 'desc',
  ) {
    return this.unitsService.fetchUnits({
      q,
      limit: limit !== undefined ? Number(limit) : undefined,
      offset: offset !== undefined ? Number(offset) : undefined,
      order_by: orderBy,
      order_dir: orderDir,
    });
  }

  /**
   * Retrieves a single unit by its identifier.
   */
  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.unitsService.getUnitById(Number(id));
  }

  /**
   * Updates an existing unit.
   */
  @Put(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.unitsService.updateUnit(Number(id), body);
  }

  /**
   * Deletes one or multiple units.
   */
  @Delete()
  delete(@Body() body: any) {
    return this.unitsService.deleteUnit(body);
  }
}