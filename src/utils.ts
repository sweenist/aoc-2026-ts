export const toolkitPipe = (value: any, ...funcs: Function[]) => {
  funcs.reduce((prev, func) => func(prev), value);
}