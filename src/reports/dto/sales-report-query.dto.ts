import { ReportBaseQueryDto } from './report-base-query.dto';

export class SalesReportQueryDto extends ReportBaseQueryDto {
  group_by?: 'day' | 'month' | 'item' | 'user';
}
