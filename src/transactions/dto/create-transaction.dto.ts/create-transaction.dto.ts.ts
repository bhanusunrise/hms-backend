export class CreateTransactionDto {
  from_account_id?: number;
  to_account_id?: number;
  amount: number;
  type: 'cash_in' | 'cash_out' | 'sale_return';   
  description?: string; 
}