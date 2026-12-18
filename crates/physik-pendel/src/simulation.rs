//! Time stepping of the pendulum and of its small-angle approximation side by side.
//!
//! The simulation holds state only. It does not know about animation frames: the caller says how
//! much time has passed.

use crate::physics::{self, Energies, Params, State};
use applets_core::math::{to_degrees, to_radians};
use applets_core::signal::UpwardCrossingPeriod;
use std::collections::VecDeque;

/// Values recorded at a fixed interval for the diagrams.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Sample {
    pub time: f64,
    /// Angle of the full (nonlinear) pendulum in rad.
    pub nonlinear: f64,
    /// Angle of the small-angle approximation in rad.
    pub linear: f64,
    pub energies: Energies,
}

/// Current values for the readouts.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Snapshot {
    pub time: f64,
    pub nonlinear: State,
    pub linear: State,
    pub energies: Energies,
    /// Total energy at the start of the run or at the last parameter change in J.
    pub reference_energy: f64,
    /// Relative deviation of the total energy from the reference energy.
    pub energy_drift: f64,
    /// Period measured from successive upward zero crossings in s, `None` until two were seen.
    pub measured_period: Option<f64>,
}

/// Step sizes and history length.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Options {
    /// Fixed integration step in s.
    pub step: f64,
    /// Time between recorded samples in s.
    pub sample_interval: f64,
    /// How long samples are kept in s.
    pub retention: f64,
}

impl Default for Options {
    fn default() -> Self {
        Self {
            step: 1.0 / 1000.0,
            sample_interval: 1.0 / 100.0,
            retention: 40.0,
        }
    }
}

#[derive(Debug, Clone)]
pub struct Simulation {
    params: Params,
    options: Options,
    initial_angle: f64,
    nonlinear: State,
    linear: State,
    time: f64,
    pending: f64,
    since_sample: f64,
    reference_energy: f64,
    meter: UpwardCrossingPeriod,
    samples: VecDeque<Sample>,
}

impl Simulation {
    /// A pendulum at rest at `initial_angle` in rad.
    #[must_use]
    pub fn new(initial_angle: f64, params: Params, options: Options) -> Self {
        let mut simulation = Self {
            params,
            options,
            initial_angle,
            nonlinear: State::at_rest(initial_angle),
            linear: State::at_rest(initial_angle),
            time: 0.0,
            pending: 0.0,
            since_sample: 0.0,
            reference_energy: 0.0,
            meter: UpwardCrossingPeriod::new(),
            samples: VecDeque::new(),
        };
        simulation.restart();
        simulation
    }

    /// Starts again at `initial_angle` in rad, at rest.
    pub fn reset(&mut self, initial_angle: f64) {
        self.initial_angle = initial_angle;
        self.nonlinear = State::at_rest(initial_angle);
        self.linear = State::at_rest(initial_angle);
        self.restart();
    }

    /// Changes the parameters while running. The state is kept. The reference energy for the drift
    /// becomes the current energy, because changing a parameter is work done from outside.
    pub fn set_params(&mut self, params: Params) {
        self.params = params;
        self.reference_energy = physics::energies(self.nonlinear, &self.params).total;
    }

    #[must_use]
    pub fn params(&self) -> &Params {
        &self.params
    }

    /// The angle of the last start in rad.
    #[must_use]
    pub fn initial_angle(&self) -> f64 {
        self.initial_angle
    }

    /// Advances the simulation by `seconds` of simulated time in fixed integration steps.
    pub fn advance(&mut self, seconds: f64) {
        self.pending += seconds.max(0.0);
        while self.pending >= self.options.step {
            self.nonlinear = physics::step(self.nonlinear, &self.params, self.options.step, false);
            self.linear = physics::step(self.linear, &self.params, self.options.step, true);
            self.pending -= self.options.step;
            self.time += self.options.step;
            self.meter.push(self.time, self.nonlinear.theta);
            self.since_sample += self.options.step;
            if self.since_sample >= self.options.sample_interval {
                self.since_sample -= self.options.sample_interval;
                self.record();
            }
        }
    }

    #[must_use]
    pub fn snapshot(&self) -> Snapshot {
        let energies = physics::energies(self.nonlinear, &self.params);
        let energy_drift = if self.reference_energy > 0.0 {
            (energies.total - self.reference_energy) / self.reference_energy
        } else {
            0.0
        };
        Snapshot {
            time: self.time,
            nonlinear: self.nonlinear,
            linear: self.linear,
            energies,
            reference_energy: self.reference_energy,
            energy_drift,
            measured_period: self.meter.period(),
        }
    }

    /// Samples recorded at or after `from_time`, plus the one just before it so that a line
    /// reaches the left edge of a diagram.
    pub fn samples_since(&self, from_time: f64) -> impl Iterator<Item = &Sample> {
        let first_inside = self
            .samples
            .partition_point(|sample| sample.time < from_time);
        self.samples.iter().skip(first_inside.saturating_sub(1))
    }

    #[must_use]
    pub fn samples(&self) -> &VecDeque<Sample> {
        &self.samples
    }

    fn restart(&mut self) {
        self.time = 0.0;
        self.pending = 0.0;
        self.since_sample = 0.0;
        self.samples.clear();
        self.meter = UpwardCrossingPeriod::new();
        self.reference_energy = physics::energies(self.nonlinear, &self.params).total;
        self.meter.push(0.0, self.nonlinear.theta);
        self.record();
    }

    fn record(&mut self) {
        self.samples.push_back(Sample {
            time: self.time,
            nonlinear: self.nonlinear.theta,
            linear: self.linear.theta,
            energies: physics::energies(self.nonlinear, &self.params),
        });
        let oldest = self.time - self.options.retention;
        while self.samples.len() > 1 && self.samples.front().is_some_and(|s| s.time < oldest) {
            self.samples.pop_front();
        }
    }
}

/// A simulation started from an angle in degrees, for callers that work in degrees.
#[must_use]
pub fn from_degrees(angle_degrees: f64, params: Params) -> Simulation {
    Simulation::new(to_radians(angle_degrees), params, Options::default())
}

/// The angle of a state in degrees.
#[must_use]
pub fn theta_degrees(state: State) -> f64 {
    to_degrees(state.theta)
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

    /// Advances in frames of 1/60 s. `seconds` should be a multiple of 1/60 s.
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    fn run(simulation: &mut Simulation, seconds: f64) {
        let frames = (seconds * 60.0).round() as u32;
        for _ in 0..frames {
            simulation.advance(1.0 / 60.0);
        }
    }

    #[test]
    fn starts_at_rest_with_the_full_potential_energy() {
        let simulation = from_degrees(60.0, EARTH);
        let snapshot = simulation.snapshot();
        assert_eq!(snapshot.time, 0.0);
        assert_eq!(snapshot.nonlinear, State::at_rest(to_radians(60.0)));
        assert_eq!(snapshot.linear, State::at_rest(to_radians(60.0)));
        assert_eq!(snapshot.energies.kinetic, 0.0);
        let expected = 9.81 * (1.0 - to_radians(60.0).cos());
        assert!((snapshot.energies.potential - expected).abs() < 1e-12);
    }

    #[test]
    fn result_does_not_depend_on_the_frame_rate() {
        let mut slow = Simulation::new(1.0, EARTH, Options::default());
        let mut fast = Simulation::new(1.0, EARTH, Options::default());
        for _ in 0..150 {
            slow.advance(1.0 / 30.0);
        }
        for _ in 0..720 {
            fast.advance(1.0 / 144.0);
        }
        assert!((slow.snapshot().time - fast.snapshot().time).abs() < 1e-6);
        assert!((slow.snapshot().nonlinear.theta - fast.snapshot().nonlinear.theta).abs() < 1e-6);
    }

    #[test]
    fn energy_stays_constant_without_damping() {
        let mut simulation = from_degrees(100.0, EARTH);
        run(&mut simulation, 120.0);
        assert!(simulation.snapshot().energy_drift.abs() < 1e-9);
    }

    #[test]
    fn energy_decreases_with_damping() {
        let mut simulation = from_degrees(
            100.0,
            Params {
                damping: 0.4,
                ..EARTH
            },
        );
        run(&mut simulation, 20.0);
        assert!(simulation.snapshot().energy_drift < -0.5);
    }

    #[test]
    fn measured_period_is_the_exact_period_of_the_nonlinear_motion() {
        let angle = to_radians(90.0);
        let mut simulation = Simulation::new(angle, EARTH, Options::default());
        run(&mut simulation, 12.0);
        let measured = simulation.snapshot().measured_period.unwrap();
        assert!((measured - physics::exact_period(angle, &EARTH)).abs() < 1e-3);
        assert!(physics::exact_period(angle, &EARTH) / physics::small_angle_period(&EARTH) > 1.18);
    }

    #[test]
    fn small_angle_curve_follows_at_small_amplitudes_and_drifts_at_large_ones() {
        let gap = |degrees: f64| {
            let mut simulation = from_degrees(degrees, EARTH);
            run(&mut simulation, 10.0);
            simulation
                .samples()
                .iter()
                .map(|s| (s.nonlinear - s.linear).abs())
                .fold(0.0, f64::max)
                / to_radians(degrees)
        };
        assert!(gap(3.0) < 0.01);
        assert!(gap(90.0) > 0.5);
    }

    #[test]
    fn records_samples_at_the_interval_and_forgets_old_ones() {
        let options = Options {
            retention: 5.0,
            ..Options::default()
        };
        let mut simulation = Simulation::new(0.5, EARTH, options);
        run(&mut simulation, 20.0);
        let samples = simulation.samples();
        let span = samples.back().unwrap().time - samples.front().unwrap().time;
        assert!(span < 5.1);
        assert!(samples.len() > 400 && samples.len() < 600);
    }

    #[test]
    fn samples_since_includes_one_sample_before_the_window() {
        let mut simulation = Simulation::new(0.5, EARTH, Options::default());
        run(&mut simulation, 10.0);
        let from = 6.0;
        let selected: Vec<_> = simulation.samples_since(from).collect();
        assert!(selected[0].time < from && selected[1].time >= from);
        assert!(selected.iter().skip(1).all(|s| s.time >= from));
    }

    #[test]
    fn reset_returns_to_rest_at_a_new_angle() {
        let mut simulation = Simulation::new(1.0, EARTH, Options::default());
        run(&mut simulation, 10.0);
        simulation.reset(0.3);
        let snapshot = simulation.snapshot();
        assert_eq!(snapshot.time, 0.0);
        assert_eq!(snapshot.nonlinear, State::at_rest(0.3));
        assert_eq!(snapshot.measured_period, None);
        assert_eq!(simulation.samples().len(), 1);
        assert_eq!(simulation.initial_angle(), 0.3);
    }

    #[test]
    fn parameter_change_keeps_the_state_and_rebases_the_reference_energy() {
        let mut simulation = Simulation::new(1.0, EARTH, Options::default());
        run(&mut simulation, 3.0);
        let before = simulation.snapshot().nonlinear;
        simulation.set_params(Params {
            length: 2.0,
            ..EARTH
        });
        let after = simulation.snapshot();
        assert_eq!(after.nonlinear, before);
        assert_eq!(after.energy_drift, 0.0);
        run(&mut simulation, 30.0);
        assert!(simulation.snapshot().energy_drift.abs() < 1e-9);
    }

    #[test]
    fn negative_time_is_ignored_and_a_long_pause_is_stepped_through() {
        let mut simulation = Simulation::new(1.0, EARTH, Options::default());
        simulation.advance(-5.0);
        assert_eq!(simulation.snapshot().time, 0.0);
        simulation.advance(2.0);
        assert!((simulation.snapshot().time - 2.0).abs() < 1e-2);
    }

    #[test]
    fn degree_helpers_agree_with_the_state() {
        let simulation = from_degrees(45.0, EARTH);
        assert!((theta_degrees(simulation.snapshot().nonlinear) - 45.0).abs() < 1e-12);
    }
}
