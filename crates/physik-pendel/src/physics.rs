//! Mathematical pendulum: a point mass `m` on a massless rod of length `L` in a constant
//! gravitational field `g`, moving in one plane, with a damping torque proportional to the angular
//! velocity:
//!
//! ```text
//! theta'' + gamma * theta' + (g / L) * sin(theta) = 0
//! ```
//!
//! `theta` is measured from the downward vertical in radians.

use applets_core::math::{complete_elliptic_k, to_radians};
use applets_core::ode::rk4_step;
use core::f64::consts::{PI, TAU};

/// Physical parameters of the pendulum.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Params {
    /// Rod length in m.
    pub length: f64,
    /// Gravitational acceleration in m/s².
    pub gravity: f64,
    /// Damping coefficient gamma in 1/s, zero means no damping.
    pub damping: f64,
    /// Mass in kg. It scales the energies and has no influence on the motion.
    pub mass: f64,
}

impl Default for Params {
    fn default() -> Self {
        Self {
            length: 1.0,
            gravity: 9.81,
            damping: 0.0,
            mass: 1.0,
        }
    }
}

/// Angle and angular velocity.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct State {
    /// Angle in rad.
    pub theta: f64,
    /// Angular velocity in rad/s.
    pub omega: f64,
}

impl State {
    #[must_use]
    pub fn at_rest(theta: f64) -> Self {
        Self { theta, omega: 0.0 }
    }
}

/// Kinetic, potential and total energy in J.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Energies {
    pub kinetic: f64,
    pub potential: f64,
    pub total: f64,
}

/// Natural angular frequency `omega0 = sqrt(g / L)` of the small-angle motion in rad/s.
#[must_use]
pub fn natural_frequency(params: &Params) -> f64 {
    (params.gravity / params.length).sqrt()
}

/// Period `2 pi sqrt(L / g)` of the small-angle approximation in s.
#[must_use]
pub fn small_angle_period(params: &Params) -> f64 {
    TAU / natural_frequency(params)
}

/// Angular acceleration. With `linear` set, `sin(theta)` is replaced by `theta`, which is the
/// small-angle approximation.
#[must_use]
pub fn angular_acceleration(theta: f64, omega: f64, params: &Params, linear: bool) -> f64 {
    let restoring = params.gravity / params.length * if linear { theta } else { theta.sin() };
    -restoring - params.damping * omega
}

/// One Runge-Kutta step of size `dt` in s, for the full pendulum or the linear approximation.
#[must_use]
pub fn step(state: State, params: &Params, dt: f64, linear: bool) -> State {
    let [theta, omega] = rk4_step([state.theta, state.omega], dt, |y| {
        [y[1], angular_acceleration(y[0], y[1], params, linear)]
    });
    State { theta, omega }
}

/// Kinetic energy `m L² omega² / 2` and potential energy `m g L (1 - cos theta)` of the full
/// pendulum. The potential energy is zero at the lowest point.
#[must_use]
pub fn energies(state: State, params: &Params) -> Energies {
    let kinetic = 0.5 * params.mass * params.length.powi(2) * state.omega.powi(2);
    let potential = params.mass * params.gravity * params.length * (1.0 - state.theta.cos());
    Energies {
        kinetic,
        potential,
        total: kinetic + potential,
    }
}

/// Exact period of the undamped pendulum released at rest from `theta0` in s:
/// `T = 4 sqrt(L / g) K(sin(theta0 / 2))`. Infinite for `|theta0| >= pi`.
#[must_use]
pub fn exact_period(theta0: f64, params: &Params) -> f64 {
    period_ratio(theta0) * small_angle_period(params)
}

/// Ratio `T / T0` of the exact period to the small-angle period, which depends on `theta0` alone.
#[must_use]
pub fn period_ratio(theta0: f64) -> f64 {
    if theta0.abs() >= PI {
        return f64::INFINITY;
    }
    let modulus = (theta0.abs() / 2.0).sin();
    complete_elliptic_k(modulus).map_or(f64::NAN, |k| 2.0 / PI * k)
}

/// Series `1 + theta0² / 16 + 11 theta0⁴ / 3072` for `T / T0`, valid for small amplitudes.
#[must_use]
pub fn period_ratio_series(theta0: f64) -> f64 {
    1.0 + theta0.powi(2) / 16.0 + 11.0 * theta0.powi(4) / 3072.0
}

/// Relative error of the approximation `sin(theta) ~ theta` in percent for an angle in degrees.
#[must_use]
pub fn sine_error_percent(degrees: f64) -> f64 {
    let theta = to_radians(degrees);
    (theta / theta.sin() - 1.0) * 100.0
}

/// Analytic solution of the linear damped oscillator `theta'' + gamma theta' + omega0² theta = 0`
/// with `theta(0) = theta0` and `theta'(0) = 0`. Covers weak damping (oscillation), the aperiodic
/// limit and strong damping (creeping).
#[must_use]
pub fn linear_solution(t: f64, theta0: f64, params: &Params) -> State {
    let omega0 = natural_frequency(params);
    let half = params.damping / 2.0;
    let discriminant = omega0 * omega0 - half * half;
    let tolerance = 1e-9 * omega0 * omega0;

    if discriminant > tolerance {
        let omega_d = discriminant.sqrt();
        let decay = (-half * t).exp();
        return State {
            theta: theta0 * decay * ((omega_d * t).cos() + half / omega_d * (omega_d * t).sin()),
            omega: -theta0 * decay * (omega0 * omega0 / omega_d) * (omega_d * t).sin(),
        };
    }
    if discriminant >= -tolerance {
        let decay = (-half * t).exp();
        return State {
            theta: theta0 * decay * (1.0 + half * t),
            omega: -theta0 * half * half * t * decay,
        };
    }
    let root = (-discriminant).sqrt();
    let r1 = -half + root;
    let r2 = -half - root;
    let e1 = (r1 * t).exp();
    let e2 = (r2 * t).exp();
    State {
        theta: theta0 * (r1 * e2 - r2 * e1) / (r1 - r2),
        omega: theta0 * r1 * r2 * (e2 - e1) / (r1 - r2),
    }
}

/// Period `2 pi / omega_d` of the weakly damped linear oscillator in s, `None` if it does not
/// oscillate.
#[must_use]
pub fn damped_period(params: &Params) -> Option<f64> {
    let omega0 = natural_frequency(params);
    let discriminant = omega0 * omega0 - (params.damping / 2.0).powi(2);
    (discriminant > 0.0).then(|| TAU / discriminant.sqrt())
}

/// Damping coefficient at which the linear pendulum stops oscillating, `2 omega0` in 1/s.
#[must_use]
pub fn critical_damping(params: &Params) -> f64 {
    2.0 * natural_frequency(params)
}

#[cfg(test)]
#[allow(clippy::float_cmp)]
mod tests {
    use super::*;

    const EARTH: Params = Params {
        length: 1.0,
        gravity: 9.81,
        damping: 0.0,
        mass: 1.0,
    };

    fn integrate(start: State, params: &Params, steps: usize, dt: f64, linear: bool) -> State {
        (0..steps).fold(start, |state, _| step(state, params, dt, linear))
    }

    #[test]
    fn period_reduces_to_two_pi_sqrt_l_over_g_for_small_amplitudes() {
        let t0 = TAU * (1.0_f64 / 9.81).sqrt();
        assert!((small_angle_period(&EARTH) - t0).abs() < 1e-12);
        assert!((exact_period(to_radians(0.01), &EARTH) / t0 - 1.0).abs() < 1e-7);
    }

    #[test]
    fn period_ratio_is_the_known_value_at_ninety_degrees() {
        assert!((period_ratio(PI / 2.0) - 1.180_340_599_016_1).abs() < 1e-10);
    }

    #[test]
    fn period_ratio_agrees_with_the_series_for_small_angles() {
        for degrees in [5.0, 10.0, 20.0] {
            let angle = to_radians(degrees);
            let difference = (period_ratio(angle) - period_ratio_series(angle)).abs();
            assert!(difference < angle.powi(6) / 100.0, "{degrees}");
        }
    }

    #[test]
    fn period_grows_without_bound_towards_the_inverted_position() {
        assert!(period_ratio(to_radians(179.9)) > 5.0);
        assert_eq!(period_ratio(PI), f64::INFINITY);
    }

    #[test]
    fn integration_reproduces_the_exact_period_at_ninety_degrees() {
        let period = exact_period(PI / 2.0, &EARTH);
        let steps = 2000;
        let end = integrate(
            State::at_rest(PI / 2.0),
            &EARTH,
            steps,
            period / steps as f64,
            false,
        );
        assert!((end.theta - PI / 2.0).abs() < 1e-8);
        assert!(end.omega.abs() < 1e-7);
    }

    #[test]
    fn integration_follows_the_small_angle_solution() {
        let theta0 = 0.001;
        let omega0 = natural_frequency(&EARTH);
        let mut state = State::at_rest(theta0);
        let mut worst = 0.0_f64;
        for index in 1..=20_000 {
            state = step(state, &EARTH, 1e-3, false);
            let exact = theta0 * (omega0 * f64::from(index) * 1e-3).cos();
            worst = worst.max((state.theta - exact).abs());
        }
        assert!(worst / theta0 < 1e-5, "{worst}");
    }

    #[test]
    fn total_energy_is_conserved_over_many_periods_at_a_large_amplitude() {
        let params = Params {
            length: 2.5,
            mass: 3.0,
            ..EARTH
        };
        let start = State::at_rest(to_radians(150.0));
        let reference = energies(start, &params).total;
        let mut state = start;
        let mut worst = 0.0_f64;
        for index in 0..600_000 {
            state = step(state, &params, 1e-3, false);
            if index % 1000 == 0 {
                worst = worst.max((energies(state, &params).total - reference).abs() / reference);
            }
        }
        assert!(worst < 1e-9, "{worst}");
    }

    #[test]
    fn equilibrium_stays_at_rest() {
        let end = integrate(State::at_rest(0.0), &EARTH, 5000, 0.01, false);
        assert_eq!(end, State::at_rest(0.0));
    }

    #[test]
    fn pendulum_turns_back_at_the_release_angle() {
        let theta0 = to_radians(120.0);
        let half = exact_period(theta0, &EARTH) / 2.0;
        let steps = 4000;
        let end = integrate(
            State::at_rest(theta0),
            &EARTH,
            steps,
            half / steps as f64,
            false,
        );
        assert!((end.theta + theta0).abs() < 1e-6);
    }

    #[test]
    fn motion_is_independent_of_the_mass() {
        let light = integrate(
            State::at_rest(1.0),
            &Params { mass: 0.1, ..EARTH },
            2500,
            2e-3,
            false,
        );
        let heavy = integrate(
            State::at_rest(1.0),
            &Params { mass: 9.0, ..EARTH },
            2500,
            2e-3,
            false,
        );
        assert_eq!(light, heavy);
    }

    #[test]
    fn motion_is_time_reversible() {
        let forward = integrate(
            State {
                theta: 2.0,
                omega: 0.5,
            },
            &EARTH,
            6000,
            5e-4,
            false,
        );
        let back = integrate(
            State {
                theta: forward.theta,
                omega: -forward.omega,
            },
            &EARTH,
            6000,
            5e-4,
            false,
        );
        assert!((back.theta - 2.0).abs() < 1e-8);
        assert!((back.omega + 0.5).abs() < 1e-8);
    }

    #[test]
    fn damped_motion_matches_the_analytic_solution_in_every_regime() {
        let regimes = [
            ("weak damping", 0.8),
            ("almost aperiodic", 6.2),
            ("critical damping", 2.0 * 9.81_f64.sqrt()),
            ("strong damping", 14.0),
        ];
        for (name, damping) in regimes {
            let params = Params { damping, ..EARTH };
            let theta0 = 0.001;
            let mut state = State::at_rest(theta0);
            let mut worst = 0.0_f64;
            for index in 1..=6000 {
                state = step(state, &params, 1e-3, true);
                let exact = linear_solution(f64::from(index) * 1e-3, theta0, &params);
                worst = worst
                    .max((state.theta - exact.theta).abs())
                    .max((state.omega - exact.omega).abs() / 3.0);
            }
            assert!(worst / theta0 < 1e-6, "{name}: {worst}");
        }
    }

    #[test]
    fn linear_solution_starts_with_the_initial_conditions_in_every_regime() {
        for damping in [0.0, 1.0, critical_damping(&EARTH), 20.0] {
            let start = linear_solution(0.0, 0.3, &Params { damping, ..EARTH });
            assert!((start.theta - 0.3).abs() < 1e-12);
            assert!(start.omega.abs() < 1e-12);
        }
    }

    #[test]
    fn damping_never_adds_energy_and_strong_damping_never_overshoots() {
        let params = Params {
            damping: 1.5,
            ..EARTH
        };
        let mut state = State::at_rest(to_radians(120.0));
        let mut previous = energies(state, &params).total;
        for _ in 0..20_000 {
            state = step(state, &params, 1e-3, false);
            let total = energies(state, &params).total;
            assert!(total <= previous + 1e-12);
            previous = total;
        }
        let strong = Params {
            damping: 25.0,
            ..EARTH
        };
        let mut creeping = State::at_rest(0.5);
        for _ in 0..20_000 {
            creeping = step(creeping, &strong, 1e-3, false);
            assert!(creeping.theta > -1e-9);
        }
    }

    #[test]
    fn damped_period_exists_only_below_critical_damping() {
        let undamped = damped_period(&EARTH).unwrap();
        assert!((undamped - small_angle_period(&EARTH)).abs() < 1e-12);
        assert_eq!(
            damped_period(&Params {
                damping: critical_damping(&EARTH),
                ..EARTH
            }),
            None
        );
        assert_eq!(
            damped_period(&Params {
                damping: 30.0,
                ..EARTH
            }),
            None
        );
    }

    #[test]
    fn amplitude_decays_like_exp_minus_gamma_t_over_two() {
        let params = Params {
            damping: 0.5,
            ..EARTH
        };
        let period = small_angle_period(&params);
        let first = linear_solution(period / 4.0, 0.01, &params);
        let second = linear_solution(period / 4.0 + 4.0 * period, 0.01, &params);
        let ratio = second.omega.abs() / first.omega.abs();
        assert!((ratio - (-(params.damping / 2.0) * 4.0 * period).exp()).abs() < 5e-3);
    }

    #[test]
    fn energies_are_zero_at_the_bottom_and_full_potential_at_rest_at_an_angle() {
        assert_eq!(energies(State::at_rest(0.0), &EARTH).total, 0.0);
        let params = Params {
            mass: 2.0,
            length: 3.0,
            ..EARTH
        };
        let raised = energies(State::at_rest(PI / 2.0), &params);
        assert_eq!(raised.kinetic, 0.0);
        assert!((raised.potential - 2.0 * 9.81 * 3.0).abs() < 1e-12);
    }

    #[test]
    fn energies_are_purely_kinetic_at_the_bottom() {
        let params = Params {
            mass: 2.0,
            length: 3.0,
            ..EARTH
        };
        let at_bottom = energies(
            State {
                theta: 0.0,
                omega: 2.0,
            },
            &params,
        );
        assert!((at_bottom.kinetic - 0.5 * 2.0 * 9.0 * 4.0).abs() < 1e-12);
        assert_eq!(at_bottom.potential, 0.0);
    }

    #[test]
    fn sine_error_matches_the_expected_size() {
        assert!((sine_error_percent(10.0) - 0.51).abs() < 0.01);
        assert!((sine_error_percent(30.0) - 4.72).abs() < 0.01);
    }
}
