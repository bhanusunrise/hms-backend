import { CreateReturnItemDto } from '../create-return-item.dto/create-return-item.dto';

export class CreateReturnDto {
  reference_type?: string;
  reference_id?: number;
  customer_name?: string;
  user_id?: number;
  reason?: string;

  account_id?: number; // Account used for refund payout when return is approved

  items: CreateReturnItemDto[];
}
