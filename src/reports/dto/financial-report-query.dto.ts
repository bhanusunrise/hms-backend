import { ReportBaseQueryDto } from './report-base-query.dto';

export class FinancialReportQueryDto extends ReportBaseQueryDto {
  type?: 'income' | 'expense' | 'all';
}
