export interface SessionUser {
  readonly fullName: string;
  readonly username: string;
}

export const SIMULATED_USER: SessionUser = {
  fullName: 'Carlos Pérez',
  username: 'cperez',
};
