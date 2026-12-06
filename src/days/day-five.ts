import { AbstractDay } from './abstract-day.ts';
import type { Example } from '../types.ts';

export class DayFive extends AbstractDay {
  currentValue = 0;

  override partOne(example: Example): number {
    const line = this.readFile<string>(5, example);
    const actions = this.parseButtons(line);

    return traverseCombinations(actions);
  }

  override partTwo(example: Example): number {
    return 0;
  }

  parseButtons(inputs: string): Map<string, ((value: number) => void) | ((original: string, newValue: string) => void)> {
    //example: [9] [*9] [/2] [1->9] [oct] [bksp]
    const actions = new Map<string, ((value: number) => void) | ((original: string, newValue: string) => void)>();
    while (inputs.match(/\[(\*|\/|\d+|->|oct|bksp)\d*\]/)) {
      const match = inputs.match(/\[(\*|\/|\d+|->|oct|bksp)\d*\]/);
      if (!match) break;
      const button = match[1];
      console.info(`button: ${button}, key: ${match[0]}`)
      switch (button) {
        case '*':
          actions.set(match[0], this.multiply.bind(this));
          break;
        case '/':
          actions.set(match[0], this.divide.bind(this));
          break;
        case '->':
          actions.set(match[0], this.replace.bind(this));
          break;
        case 'oct':
          actions.set(match[0], this.octal.bind(this));
          break;
        case 'bksp':
          actions.set(match[0], this.backspace.bind(this));
          break;
        default:
          actions.set(match[0], this.input.bind(this, Number(button)));
      }
      inputs = inputs.replace(match[0], '');
    }
    return actions;
  }

  input(value: number) {
    this.currentValue = this.currentValue * 10 + value;
  }

  multiply(value: number) {
    this.currentValue *= value;
  }

  divide(value: number) {
    this.currentValue = Math.floor(this.currentValue / value);
  }

  replace(original: string, newValue: string) {
    let current = String(this.currentValue);
    current = current.replaceAll(original, newValue);
    this.currentValue = Number(current);
  }

  backspace() {
    this.currentValue = Math.floor(this.currentValue / 10);
  }

  octal() {
    this.currentValue = Number(Number(this.currentValue).toString(8));
  }
}

function traverseCombinations(actions: Map<string, ((value: number) => void) | ((original: string, newValue: string) => void)>): number {
  throw new Error('Function not implemented.');
}
