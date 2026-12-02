export interface FreeHour {
  readonly hour: number;
  readonly price: number;
}

export interface CourtHours {
  readonly courtId: string;
  readonly courtName: string;
  readonly hours: readonly FreeHour[];
}

export function maxDuration(hours: readonly FreeHour[], startHour: number): number {
  const free = new Set(hours.map((candidate) => candidate.hour));
  let duration = 0;
  while (free.has(startHour + duration)) {
    duration += 1;
  }
  return duration;
}

export function quote(hours: readonly FreeHour[], startHour: number, duration: number): number {
  return hours
    .filter(({ hour }) => hour >= startHour && hour < startHour + duration)
    .reduce((total, { price }) => total + price, 0);
}
