export const MIN_PASSWORD_LENGTH = 8;

export function isLongEnough(password: string): boolean {
  return password.length >= MIN_PASSWORD_LENGTH;
}

export function isConfirmed(password: string, confirmation: string): boolean {
  return password === confirmation;
}
