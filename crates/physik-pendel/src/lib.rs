//! Computation core of the pendulum applet.
//!
//! `physics` holds the equations, `simulation` the time stepping and the recorded history. The
//! `Pendulum` type at the bottom is the WebAssembly interface: the browser only draws and reads
//! numbers, every calculation happens here.

pub mod physics;
pub mod simulation;

use applets_core::math::{to_degrees, to_radians};
use physics::Params;
use simulation::{Options, Simulation};
use wasm_bindgen::prelude::wasm_bindgen;

/// Number of values per sample returned by [`Pendulum::samples_since`]:
/// time in s, angle of the pendulum in degrees, angle of the small-angle approximation in degrees,
/// kinetic, potential and total energy in J.
const SAMPLE_STRIDE: usize = 6;

/// A pendulum with its small-angle twin, advanced in fixed integration steps.
#[wasm_bindgen]
pub struct Pendulum {
    simulation: Simulation,
}

#[wasm_bindgen]
impl Pendulum {
    /// A pendulum at rest at `angle_degrees`. Length in m, gravity in m/s², damping in 1/s, mass in kg.
    #[wasm_bindgen(constructor)]
    #[must_use]
    pub fn new(angle_degrees: f64, length: f64, gravity: f64, damping: f64, mass: f64) -> Pendulum {
        let params = Params {
            length,
            gravity,
            damping,
            mass,
        };
        Pendulum {
            simulation: Simulation::new(to_radians(angle_degrees), params, Options::default()),
        }
    }

    /// Starts again at `angle_degrees` at rest.
    pub fn reset(&mut self, angle_degrees: f64) {
        self.simulation.reset(to_radians(angle_degrees));
    }

    pub fn set_length(&mut self, length: f64) {
        self.update(|params| params.length = length);
    }

    pub fn set_gravity(&mut self, gravity: f64) {
        self.update(|params| params.gravity = gravity);
    }

    pub fn set_damping(&mut self, damping: f64) {
        self.update(|params| params.damping = damping);
    }

    pub fn set_mass(&mut self, mass: f64) {
        self.update(|params| params.mass = mass);
    }

    /// Advances the simulated time by `seconds`.
    pub fn advance(&mut self, seconds: f64) {
        self.simulation.advance(seconds);
    }

    /// Simulated time since the start in s.
    #[must_use]
    pub fn time(&self) -> f64 {
        self.simulation.snapshot().time
    }

    /// Angle of the pendulum in degrees.
    #[must_use]
    pub fn theta_degrees(&self) -> f64 {
        to_degrees(self.simulation.snapshot().nonlinear.theta)
    }

    /// Angle of the pendulum in rad, for drawing.
    #[must_use]
    pub fn theta_radians(&self) -> f64 {
        self.simulation.snapshot().nonlinear.theta
    }

    /// Angle of the small-angle approximation in rad, for drawing.
    #[must_use]
    pub fn linear_theta_radians(&self) -> f64 {
        self.simulation.snapshot().linear.theta
    }

    /// Angular velocity of the pendulum in rad/s.
    #[must_use]
    pub fn omega(&self) -> f64 {
        self.simulation.snapshot().nonlinear.omega
    }

    #[must_use]
    pub fn kinetic_energy(&self) -> f64 {
        self.simulation.snapshot().energies.kinetic
    }

    #[must_use]
    pub fn potential_energy(&self) -> f64 {
        self.simulation.snapshot().energies.potential
    }

    #[must_use]
    pub fn total_energy(&self) -> f64 {
        self.simulation.snapshot().energies.total
    }

    /// Total energy at the start or at the last parameter change in J.
    #[must_use]
    pub fn reference_energy(&self) -> f64 {
        self.simulation.snapshot().reference_energy
    }

    /// Deviation of the total energy from the reference energy in percent.
    #[must_use]
    pub fn energy_drift_percent(&self) -> f64 {
        self.simulation.snapshot().energy_drift * 100.0
    }

    /// Period measured in the simulation in s, `undefined` until two periods were seen.
    #[must_use]
    pub fn measured_period(&self) -> Option<f64> {
        self.simulation.snapshot().measured_period
    }

    /// Natural angular frequency in rad/s.
    #[must_use]
    pub fn natural_frequency(&self) -> f64 {
        physics::natural_frequency(self.simulation.params())
    }

    /// Small-angle period in s.
    #[must_use]
    pub fn small_angle_period(&self) -> f64 {
        physics::small_angle_period(self.simulation.params())
    }

    /// Exact undamped period for the start angle in s.
    #[must_use]
    pub fn exact_period(&self) -> f64 {
        physics::exact_period(self.simulation.initial_angle(), self.simulation.params())
    }

    /// Difference of the exact period from the small-angle period in percent.
    #[must_use]
    pub fn period_deviation_percent(&self) -> f64 {
        (physics::period_ratio(self.simulation.initial_angle()) - 1.0) * 100.0
    }

    /// Period of the weakly damped linear oscillator in s, `undefined` if it does not oscillate.
    #[must_use]
    pub fn damped_period(&self) -> Option<f64> {
        physics::damped_period(self.simulation.params())
    }

    /// Damping coefficient where the linear pendulum stops oscillating in 1/s.
    #[must_use]
    pub fn critical_damping(&self) -> f64 {
        physics::critical_damping(self.simulation.params())
    }

    /// Number of values per sample in [`Pendulum::samples_since`].
    #[must_use]
    pub fn sample_stride() -> usize {
        SAMPLE_STRIDE
    }

    /// Recorded samples from `from_time` on (plus the one before), flattened with
    /// [`Pendulum::sample_stride`] values each.
    #[must_use]
    pub fn samples_since(&self, from_time: f64) -> Vec<f64> {
        let mut flat = Vec::new();
        for sample in self.simulation.samples_since(from_time) {
            flat.extend_from_slice(&[
                sample.time,
                to_degrees(sample.nonlinear),
                to_degrees(sample.linear),
                sample.energies.kinetic,
                sample.energies.potential,
                sample.energies.total,
            ]);
        }
        flat
    }
}

impl Pendulum {
    fn update(&mut self, change: impl FnOnce(&mut Params)) {
        let mut params = *self.simulation.params();
        change(&mut params);
        self.simulation.set_params(params);
    }
}

/// Ratio of the exact period to the small-angle period for a start angle in degrees.
#[wasm_bindgen]
#[must_use]
pub fn period_ratio(angle_degrees: f64) -> f64 {
    physics::period_ratio(to_radians(angle_degrees))
}

/// Difference of the exact period from the small-angle period in percent for a start angle in degrees.
#[wasm_bindgen]
#[must_use]
pub fn period_deviation_percent(angle_degrees: f64) -> f64 {
    (period_ratio(angle_degrees) - 1.0) * 100.0
}

/// Relative error of the approximation sin(theta) ~ theta in percent for an angle in degrees.
#[wasm_bindgen]
#[must_use]
pub fn sine_error_percent(angle_degrees: f64) -> f64 {
    physics::sine_error_percent(angle_degrees)
}

#[cfg(test)]
#[allow(clippy::float_cmp)]
mod tests {
    use super::*;

    #[test]
    fn interface_reports_consistent_values() {
        let mut pendulum = Pendulum::new(60.0, 1.0, 9.81, 0.0, 2.0);
        assert!((pendulum.theta_degrees() - 60.0).abs() < 1e-12);
        assert_eq!(pendulum.kinetic_energy(), 0.0);
        assert!((pendulum.small_angle_period() - 2.006).abs() < 1e-3);
        assert!((pendulum.period_deviation_percent() - 7.32).abs() < 0.01);

        pendulum.advance(1.0);
        assert!((pendulum.time() - 1.0).abs() < 1e-2);
        let total = pendulum.kinetic_energy() + pendulum.potential_energy();
        assert!((total - pendulum.total_energy()).abs() < 1e-12);
        assert!(pendulum.energy_drift_percent().abs() < 1e-7);
    }

    #[test]
    fn setters_change_the_physics_and_reset_restarts() {
        let mut pendulum = Pendulum::new(45.0, 1.0, 9.81, 0.0, 1.0);
        pendulum.set_length(4.0);
        assert!((pendulum.small_angle_period() - 4.012).abs() < 1e-3);
        pendulum.set_gravity(1.62);
        pendulum.set_damping(7.0);
        assert_eq!(pendulum.damped_period(), None);
        pendulum.advance(2.0);
        pendulum.reset(90.0);
        assert_eq!(pendulum.time(), 0.0);
        assert!((pendulum.theta_degrees() - 90.0).abs() < 1e-12);
        assert_eq!(pendulum.measured_period(), None);
    }

    #[test]
    fn samples_are_flattened_with_the_documented_stride() {
        let mut pendulum = Pendulum::new(30.0, 1.0, 9.81, 0.0, 1.0);
        pendulum.advance(2.0);
        let flat = pendulum.samples_since(0.0);
        assert!(!flat.is_empty());
        assert_eq!(flat.len() % Pendulum::sample_stride(), 0);
        assert!((flat[1] - 30.0).abs() < 1e-12);
        assert!((flat[2] - 30.0).abs() < 1e-12);
    }

    #[test]
    fn table_helpers_match_known_values() {
        assert!((period_ratio(90.0) - 1.180_340_6).abs() < 1e-6);
        assert!((period_deviation_percent(90.0) - 18.034).abs() < 1e-3);
        assert!((sine_error_percent(30.0) - 4.72).abs() < 0.01);
    }
}
