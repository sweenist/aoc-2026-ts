import { AbstractDay } from './abstract-day.ts';
import type { Example } from '../types.ts';
import { log } from '../utils.ts';
import { sum, uniq } from 'es-toolkit';

export class DayFive extends AbstractDay {
  currentValue = 0;
  firstNodes: string[] = [];

  override partOne(example: Example): number {
    const line = this.readFile<string>(5, example);
    const actions = this.parseButtons(line);

    return this.traverseCombinations(actions, 3);
  }

  override partTwo(example: Example): number {
    const line = this.readFile<string>(5, example);
    const actions = this.parseButtons(line);

    return this.traverseCombinations(actions);
  }

  parseButtons(inputs: string): Map<string, (() => void)> {
    //example: [9] [*9] [/2] [1->9] [oct] [bksp]
    const actions = new Map<string, (() => void)>();
    const regex = new RegExp(/\[(\*|\/|\d|oct|bksp)(->)?(\d*)\]/);
    while (inputs.match(regex)) {
      const match = inputs.match(regex);

      if (!match) break;
      const button = match[1];
      switch (button) {
        case '*':
          actions.set(match[0], this.multiply.bind(this, Number(match[3])));
          break;
        case '/':
          actions.set(match[0], this.divide.bind(this, Number(match[3])));
          break;
        case 'oct':
          actions.set(match[0], this.octal.bind(this));
          break;
        case 'bksp':
          actions.set(match[0], this.backspace.bind(this));
          break;
        default:
          if (match[2] && match[2] === '->') {
            actions.set(match[0], this.replace.bind(this, button, match[3]));
            if (button === "0")
              this.firstNodes.push(match[0]);
            break;
          } else {
            actions.set(match[0], this.input.bind(this, Number(button)));
            this.firstNodes.push(match[0])
            break;
          }

      }
      inputs = inputs.replace(match[0], '');
    }
    return actions;
  }

  input(value: number) {
    this.currentValue = this.currentValue * 10 + value;
  }

  multiply(value: number) {
    this.currentValue = this.currentValue * value;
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

  traverseCombinations(actions: Map<string, (() => void)>, maxDepth?: number | undefined): number {
    const combinations = new Map<string, number>();
    const buttons = Array.from(actions.keys());

    for (let first of this.firstNodes) {
      const a = actions.get(first)!;
      if (!a) {
        log.warn(`${first} doesn't have a function`);
      }
      a.call(this);
      combinations.set(first, this.currentValue);
      this.combine(first, buttons, actions, combinations, maxDepth);
    }

    return sum(uniq(Array.from(combinations.values())));
  }

  combine(
    combo: string,
    buttons: string[], actions: Map<string, (() => void)>,
    combinations: Map<string, number>,
    maxDepth: number | undefined, depth = 1) {
    if (maxDepth && depth >= maxDepth)
      return;

    for (const button of buttons) {
      const action = actions.get(button);
      if (!action) {
        log.warn(`${button} doesn't have a function`);
      }
      this.currentValue = combinations.get(combo)!;
      action?.call(this);
      if (this.currentValue > 10000)
        this.currentValue = combinations.get(combo)!;

      const newCombo = `${combo}${button}`;
      combinations.set(newCombo, this.currentValue);

      this.combine(newCombo, buttons, actions, combinations, maxDepth, depth + 1);
    }
  }
}
