export interface CustomerSummary {
  readonly id: string;
  readonly fullName: string;
  readonly phone: string;
}

export interface CustomerPage {
  readonly items: readonly CustomerSummary[];
  readonly total: number;
}

export interface CustomerQuery {
  readonly search: string;
  readonly page: number;
  readonly pageSize: number;
}
