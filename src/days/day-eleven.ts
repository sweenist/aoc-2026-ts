import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example } from '../types.ts';
import { reverse } from 'es-toolkit/compat';
import { uniq } from 'es-toolkit';
import { sum } from 'es-toolkit/bigint';
import { combine, Interval } from '../specialTypes/interval.ts';

type Operation = 'ADD' | 'SUBTRACT';
type Comparator = '<' | '>';

class Assembler {
  constructor(source: string, x: number, operation: Operation, conditional?: string) {
    this.x = x;
    this.operation = operation;
    this.source = source;
    if (conditional) {
      const parts = conditional.split(' ');
      this.comparator = parts[0] as Comparator;
      this.conditionalValue = Number(parts[1]);
    }
  }

  x: number;
  operation: Operation;
  conditionalValue?: number;
  comparator?: Comparator;
  source: string;

  action(value: number): number {
    if (this.comparator && !this.canDo(value)) {
      return value;
    }
    switch (this.operation) {
      case 'ADD':
        return value + this.x;
      case 'SUBTRACT':
        return this.x - value;
    }
  }

  invert(value: Interval): Interval[] {
    let previous: Interval;

    switch (this.operation) {
      case 'ADD':
        previous = new Interval(
          value.value[0] - this.x,
          value.value[1] - this.x
        );
        break;
      case 'SUBTRACT':
        previous = new Interval(
          this.x - value.value[1],
          this.x - value.value[0]
        );
        break;
    }

    if (!this.comparator)
      return [previous];

    const executedRange = this.comparator === '<'
      ? new Interval(Number.NEGATIVE_INFINITY, this.conditionalValue! - 1)
      : new Interval(this.conditionalValue! + 1, Number.POSITIVE_INFINITY);

    const nonExecutedRange = this.comparator === '<'
      ? new Interval(this.conditionalValue!, Number.POSITIVE_INFINITY)
      : new Interval(Number.NEGATIVE_INFINITY, this.conditionalValue!);


    return combine([
      previous.intersect(executedRange),
      value.intersect(nonExecutedRange),
    ].filter((interval): interval is Interval => interval !== undefined));
  }

  canDo(value: number): boolean {
    switch (this.comparator) {
      case '<':
        return value < this.conditionalValue!;
      case '>':
        return value > this.conditionalValue!;
      default:
        return true;
    }
  }
}

export class DayEleven extends AbstractDay {

  override partOne(example: Example): Answer {
    const instructions = this.parseInstructions(this.readFile<string[]>(11, example));
    return this.program(2026, instructions);
  }

  override partTwo(example: Example): Answer {
    const instructions = this.parseInstructions(this.readFile<string[]>(11, example));
    return this.disassemble(2026, instructions);
  }

  parseInstructions(input: string[]): Assembler[] {
    const returnAssembly: Assembler[] = []
    for (const line of input) {
      const conditionalREx = new RegExp(/if acc ([<|>] -?\d+)$/);
      const additiveREx = new RegExp(/^acc = acc \+ (-?\d+)/);
      const subtractiveREx = new RegExp(/^acc = (-?\d+) - acc/);

      const conditionalMatches = line.match(conditionalREx);
      const additiveMatches = line.match(additiveREx);
      const subtractiveMatches = line.match(subtractiveREx);

      const x = (additiveMatches && Number(additiveMatches[1]))
        || (subtractiveMatches && Number(subtractiveMatches[1]));
      const operation: Operation = additiveMatches ? 'ADD' : 'SUBTRACT';
      const conditional = conditionalMatches && conditionalMatches[1];
      returnAssembly.push(new Assembler(line, x!, operation, conditional ?? undefined));
    }
    return returnAssembly;
  }

  program(input: number, instructionSet: Assembler[]): number {
    let acc = input;
    for (const assembler of instructionSet)
      acc = assembler.action(acc);

    return acc;
  }

  disassemble(output: number, instructionSet: Assembler[]): number {
    let possibilities: Interval[] = [];
    possibilities.push(new Interval(output, output));

    const backStack = reverse(instructionSet);

    for (const instruction of backStack) {
      const previous: Interval[] = [];
      console.info(instruction.source)

      for (const interval of possibilities) {
        for (const result of instruction.invert(interval)) {
          previous.push(result);
        }
      }
      possibilities = combine(previous);
    }
    // for (const interval of possibilities) {
    //   console.info(`\tLow: ${interval.value[0]}; High: ${interval.value[1]}; Range: ${interval.value[1] - interval.value[0] + 1}`);
    // }
    return possibilities.reduce((acc, interval) => acc + interval.value[1] - interval.value[0] + 1, 0);
  }
}
