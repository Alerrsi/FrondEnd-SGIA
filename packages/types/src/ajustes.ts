/** Parámetros del sistema (`GET/PUT /api/settings`). Los horarios son informativos. */
export interface SystemSettings {
  stock_warning_margin: number;
  weekday_open: string;
  weekday_close: string;
  saturday_open: string;
  saturday_close: string;
}
