export type ConfirmTone = 'danger' | 'warning';

export interface ConfirmOptions {
  readonly title: string;
  readonly message: string;
  readonly confirmLabel?: string;
  readonly tone?: ConfirmTone;
}
