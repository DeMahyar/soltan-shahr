export type Props = {
  level: number;
  seed: number;
  ms: number;
  award: (value: number, label?: string) => void;
};
export const duration = 30000;
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
// Local puzzle randomness doesn't consume a draw from the economic/event simulation.
export function dice(seed: number) {
  let state = seed >>> 0;
  return (n: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * n);
  };
}
export function mix<T>(items: readonly T[], seed: number) {
  const a = items.slice(),
    pick = dice(seed);
  for (let i = a.length - 1; i > 0; i--) {
    const j = pick(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
