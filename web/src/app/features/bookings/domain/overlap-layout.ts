import { TimeOfDay, timeToMinutes } from '../../../shared/domain/time-of-day';

export interface Timed {
  readonly from: TimeOfDay;
  readonly to: TimeOfDay;
}

export interface LaidOut<T extends Timed> {
  readonly item: T;
  readonly lane: number;
  readonly laneCount: number;
}

interface Placement {
  readonly lane: number;
  readonly clusterId: number;
}

function startOf(item: Timed): number {
  return timeToMinutes(item.from);
}

function endOf(item: Timed): number {
  return timeToMinutes(item.to);
}

function placeItems<T extends Timed>(items: readonly T[]): Placement[] {
  const order = items
    .map((_, index) => index)
    .sort((a, b) => startOf(items[a]) - startOf(items[b]) || endOf(items[a]) - endOf(items[b]));
  const placements: Placement[] = new Array(items.length);
  let laneEnds: number[] = [];
  let clusterEnd = -1;
  let clusterId = -1;

  for (const index of order) {
    const start = startOf(items[index]);
    const end = endOf(items[index]);
    if (start >= clusterEnd) {
      laneEnds = [];
      clusterId += 1;
      clusterEnd = end;
    } else {
      clusterEnd = Math.max(clusterEnd, end);
    }
    const freeLane = laneEnds.findIndex((laneEnd) => laneEnd <= start);
    const lane = freeLane === -1 ? laneEnds.length : freeLane;
    laneEnds[lane] = end;
    placements[index] = { lane, clusterId };
  }
  return placements;
}

export function layoutOverlaps<T extends Timed>(items: readonly T[]): LaidOut<T>[] {
  const placements = placeItems(items);
  const lanesPerCluster = new Map<number, number>();
  for (const { clusterId, lane } of placements) {
    lanesPerCluster.set(clusterId, Math.max(lanesPerCluster.get(clusterId) ?? 0, lane + 1));
  }
  return items.map((item, index) => ({
    item,
    lane: placements[index].lane,
    laneCount: lanesPerCluster.get(placements[index].clusterId) ?? 1,
  }));
}
