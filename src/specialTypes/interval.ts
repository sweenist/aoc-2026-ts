
export class Interval<T = number | bigint> {
  constructor(min: T, max: T) {
    this.value = [min, max];
  }
  value: readonly [min: T, max: T];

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