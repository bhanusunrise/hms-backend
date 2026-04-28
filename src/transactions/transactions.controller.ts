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

/**
 * Controller responsible for handling transaction-related endpoints.
 * All routes are protected using JWT authentication.
 */
@UseGuards(JwtGuard)
@Controller('transactions')
export class TransactionsController {
  constructor(private transactionsService: TransactionsService) {}

  /**
   * Create a new transaction.
   * Supports cash in, cash out, and other transaction types.
   */
  @Post()
  create(@Body() body: CreateTransactionDto) {
    return this.transactionsService.createTransaction(body);
  }

  /**
   * Fetch transactions with optional filtering, search, sorting, and pagination.
   * Existing behavior is preserved when query parameters are not provided.
   */
  @Get()
  fetch(
    @Query('q') q?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('order_by') orderBy?: string,
    @Query('order_dir') orderDir?: 'asc' | 'desc',
    @Query('type') type?: string,
  ) {
    return this.transactionsService.fetchTransactions({
      q,
      type,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
      order_by: orderBy,
      order_dir: orderDir,
    });
  }
}