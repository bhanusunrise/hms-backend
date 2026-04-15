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

  @Post()
  create(@Body() body: any) {
    return this.itemsService.createItem(body);
  }

  @Get()
  fetch(@Query() query: any) {
    return this.itemsService.fetchItems(query);
  }

  // 🔥 GET BY BARCODE (place BEFORE :id route to avoid conflict)
  @Get('barcode/:barcode')
  getByBarcode(@Param('barcode') barcode: string) {
    return this.itemsService.getItemByBarcode(barcode);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.itemsService.getItemById(Number(id));
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.itemsService.updateItem(Number(id), body);
  }

  @Delete()
  delete(@Body() body: any) {
    return this.itemsService.deleteItem(body);
  }
}