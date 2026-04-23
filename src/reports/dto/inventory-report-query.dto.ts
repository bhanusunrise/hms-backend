import { ReportBaseQueryDto } from './report-base-query.dto';

export class InventoryReportQueryDto extends ReportBaseQueryDto {
  low_stock_only?: boolean;
}
