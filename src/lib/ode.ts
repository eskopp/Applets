/**
 * One step of the classical fourth-order Runge-Kutta method for `y' = f(y)` with step `dt`.
 *
 * The right-hand side must not depend on time explicitly, which holds for every autonomous system.
 * Add time as a state component otherwise. Nothing in this file touches the DOM.
 */
export function rk4Step(
  state: readonly number[],
  dt: number,
  derivative: (state: readonly number[]) => readonly number[],
): number[] {
  const advance = (base: readonly number[], slope: readonly number[], factor: number): number[] =>
    base.map((value, index) => value + factor * (slope[index] ?? 0));
  const k1 = derivative(state);
  const k2 = derivative(advance(state, k1, 0.5 * dt));
  const k3 = derivative(advance(state, k2, 0.5 * dt));
  const k4 = derivative(advance(state, k3, dt));
  return state.map(
    (value, index) =>
      value +
      (dt / 6) *
        ((k1[index] ?? 0) + 2 * (k2[index] ?? 0) + 2 * (k3[index] ?? 0) + (k4[index] ?? 0)),
  );
}
