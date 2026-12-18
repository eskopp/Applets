//! Fixed-step integration of ordinary differential equations.

/// One step of the classical fourth-order Runge-Kutta method for `y' = f(y)` with step `dt`.
///
/// The state is a fixed-size array. The right-hand side must not depend on time explicitly, which
/// holds for every autonomous system. Add time as a state component otherwise.
pub fn rk4_step<const N: usize>(
    state: [f64; N],
    dt: f64,
    derivative: impl Fn(&[f64; N]) -> [f64; N],
) -> [f64; N] {
    let advance = |base: &[f64; N], slope: &[f64; N], factor: f64| -> [f64; N] {
        core::array::from_fn(|i| base[i] + factor * slope[i])
    };
    let k1 = derivative(&state);
    let k2 = derivative(&advance(&state, &k1, 0.5 * dt));
    let k3 = derivative(&advance(&state, &k2, 0.5 * dt));
    let k4 = derivative(&advance(&state, &k3, dt));
    core::array::from_fn(|i| state[i] + dt / 6.0 * (k1[i] + 2.0 * k2[i] + 2.0 * k3[i] + k4[i]))
}

#[cfg(test)]
#[allow(clippy::float_cmp)]
mod tests {
    use super::*;

    #[test]
    fn integrates_exponential_decay_accurately() {
        let mut state = [1.0];
        for _ in 0..1000 {
            state = rk4_step(state, 0.001, |y| [-y[0]]);
        }
        assert!((state[0] - (-1.0_f64).exp()).abs() < 1e-14);
    }

    #[test]
    fn converges_with_fourth_order() {
        let error = |steps: u32| {
            let dt = 1.0 / f64::from(steps);
            let mut state = [1.0, 0.0];
            for _ in 0..steps {
                state = rk4_step(state, dt, |y| [y[1], -y[0]]);
            }
            (state[0] - 1.0_f64.cos()).abs()
        };
        let ratio = error(20) / error(40);
        assert!((ratio - 16.0).abs() < 1.0, "ratio {ratio}");
    }

    #[test]
    fn leaves_an_equilibrium_untouched() {
        let state = rk4_step([0.0, 0.0], 0.5, |y| [y[1], -y[0]]);
        assert_eq!(state, [0.0, 0.0]);
    }
}
