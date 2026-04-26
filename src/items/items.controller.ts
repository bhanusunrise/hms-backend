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
import { ItemsService } from './items.service';
import { JwtGuard } from 'src/auth/guards/jwt.guard';

@UseGuards(JwtGuard)
@Controller('items')
export class ItemsController {
  constructor(private itemsService: ItemsService) {}

  /**
   * Description: Create a new item.
   */
  @Post()
  create(@Body() body: any) {
    return this.itemsService.createItem(body);
  }

  /**
   * Description: Fetch items with optional search, sorting, and pagination.
   */
  @Get()
  fetch(@Query() query: any) {
    return this.itemsService.fetchItems(query);
  }

  /**
   * Description: Retrieve item by barcode.
   * Notes: Defined before :id route to prevent routing conflicts.
   */
  @Get('barcode/:barcode')
  getByBarcode(@Param('barcode') barcode: string) {
    return this.itemsService.getItemByBarcode(barcode);
  }

  /**
   * Description: Retrieve item by ID.
   */
  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.itemsService.getItemById(Number(id));
  }

  /**
   * Description: Update item by ID.
   */
  @Put(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.itemsService.updateItem(Number(id), body);
  }

  /**
   * Description: Delete item(s).
   */
  @Delete()
  delete(@Body() body: any) {
    return this.itemsService.deleteItem(body);
  }
}