
export class Interval<T = number | bigint> {
  constructor(min: T, max: T) {
    this.value = [min, max];
  }
  value: [min: T, max: T];

  inRange(value: T): T {
    return value >= this.value[0] && this.value[1] >= value
      ? value
      : -1 as T;
  }

  intersect(other: Interval<T>): Interval<T> | undefined {
    const min = this.value[0] > other.value[0] ? this.value[0] : other.value[0];
    const max = this.value[1] < other.value[1] ? this.value[1] : other.value[1];
    return min <= max ? new Interval(min, max) : undefined;
  }
}

const addOne = <T extends number | bigint>(value: T): T => {
  if (typeof value === 'bigint')
    return (value + 1n) as T;
  if (typeof value === 'number')
    return (value + 1) as T;
  throw new Error(`This should never happen but I'm merely satisfying generic weirdness`);
}

export const combine = (intervals: Interval[]): Interval[] => {
  intervals.sort((a, b) => (a.value[0] < b.value[0] ? -1 : a.value[0] > b.value[0] ? 1 : 0));

  const result: Interval[] = [];

  for (const [low, high] of intervals.map((x) => x.value)) {
    const last = result.at(-1);

    if (last && low <= addOne(last.value[1]))
      last.value[1] = high > last.value[1] ? high : last.value[1];
    else
      result.push(new Interval(low, high));
  }

  return result;
}