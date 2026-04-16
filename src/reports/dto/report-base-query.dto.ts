export class ReportBaseQueryDto {
  from_date?: string; // ISO
  to_date?: string;   // ISO
  limit?: number;
  offset?: number;

  location_id?: number;
  item_id?: number;
  supplier_id?: number;
}