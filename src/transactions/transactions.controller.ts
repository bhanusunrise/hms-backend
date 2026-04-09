import {
  Controller,
  Post,
  Body,
  UseGuards,
  Get,
  Query,
} from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { JwtGuard } from 'src/auth/guards/jwt.guard';
import { CreateTransactionDto } from './dto/create-transaction.dto.ts/create-transaction.dto.ts';

@UseGuards(JwtGuard)
@Controller('transactions')
export class TransactionsController {
  constructor(private transactionsService: TransactionsService) {}

  // 🔹 CREATE (Cash In / Cash Out)
  @Post()
  create(@Body() body: CreateTransactionDto) {
    return this.transactionsService.createTransaction(body);
  }

  // 🔹 FETCH (Basic list)
  @Get()
  fetch(@Query() query: any) {
    return this.transactionsService.fetchTransactions(query);
  }
}