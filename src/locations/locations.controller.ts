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

  /**
   * Description: Create a new location.
   * Notes: Name is required. Description is optional.
   */
  @Post()
  create(@Body() body: { name: string; description?: string }) {
    return this.service.create(body.name, body.description);
  }

  /**
   * Description: Fetch all locations with optional search, sorting, and pagination.
   * Notes:
   * - Maintains backward compatibility when query params are not provided.
   * - Converts query params to proper types before passing to service.
   * Params:
   *   - q: Search keyword
   *   - limit: Number of records
   *   - offset: Pagination offset
   *   - order_by: Column to sort
   *   - order_dir: Sorting direction (asc or desc)
   */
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
      limit: limit !== undefined ? Number(limit) : undefined,
      offset: offset !== undefined ? Number(offset) : undefined,
      order_by,
      order_dir,
    });
  }

  /**
   * Description: Fetch a single location by ID.
   */
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(Number(id));
  }

  /**
   * Description: Update a location.
   * Notes: Only provided fields will be updated.
   */
  @Put(':id')
  update(
    @Param('id') id: string,
    @Body()
    body: { name?: string; description?: string | null },
  ) {
    return this.service.update(Number(id), body);
  }

  /**
   * Description: Delete one or multiple locations.
   * Notes:
   * - Supports single (id) and bulk (ids[]) deletion.
   * - At least one identifier must be provided.
   */
  @Delete()
  delete(@Body() body: { id?: number; ids?: number[] }) {
    return this.service.delete(body);
  }
}