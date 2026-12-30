
export class Interval {
  constructor(min: number, max: number) {
    this.value = [min, max];
  }
  value: [min: number, max: number];

  inRange(value: number): number {
    return value >= this.value[0] && this.value[1] >= value
      ? value
      : -1;
  }

  intersect(other: Interval): Interval | undefined {
    const min = this.value[0] > other.value[0] ? this.value[0] : other.value[0];
    const max = this.value[1] < other.value[1] ? this.value[1] : other.value[1];
    return min <= max ? new Interval(min, max) : undefined;
  }
}

export const combine = (intervals: Interval[]): Interval[] => {
  intervals.sort((a, b) => (a.value[0] < b.value[0] ? -1 : a.value[0] > b.value[0] ? 1 : 0));

  const result: Interval[] = [];

  for (const [low, high] of intervals.map((x) => x.value)) {
    const last = result.at(-1);

    if (last && low <= last.value[1] + 1)
      last.value[1] = high > last.value[1] ? high : last.value[1];
    else
      result.push(new Interval(low, high));
  }

  return result;
}