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
import { AccountsService } from './accounts.service';
import { JwtGuard } from 'src/auth/guards/jwt.guard';
import { FetchAccountsDto } from './dto/fetch-accounts.dto/fetch-accounts.dto';

@UseGuards(JwtGuard)
@Controller('accounts')
export class AccountsController {
  constructor(private accountsService: AccountsService) {}

  // 🔹 CREATE
  @Post()
  create(@Body() body: any) {
    return this.accountsService.createAccount(body);
  }

// 🔹 FETCH
@Get()
fetch(@Query() query:  FetchAccountsDto) {
  return this.accountsService.fetchAccounts(query);
}

  // 🔹 GET ONE
  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.accountsService.getAccountById(Number(id));
  }

  // 🔹 UPDATE
  @Put(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.accountsService.updateAccount(Number(id), body);
  }

  // 🔹 DELETE
  @Delete()
  delete(@Body() body: any) {
    return this.accountsService.deleteAccount(body);
  }
}