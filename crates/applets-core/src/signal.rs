//! Analysis of sampled signals.

/// Detects upward zero crossings of a signal and reports the time between the last two.
///
/// Crossing times are interpolated linearly between the two samples around the crossing.
#[derive(Debug, Clone, Default)]
pub struct UpwardCrossingPeriod {
    previous: Option<(f64, f64)>,
    last_crossing: Option<f64>,
    period: Option<f64>,
}

impl UpwardCrossingPeriod {
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Feeds the next sample. Times must increase.
    pub fn push(&mut self, time: f64, value: f64) {
        if let Some((before_time, before_value)) = self.previous
            && before_value < 0.0
            && value >= 0.0
        {
            let fraction = -before_value / (value - before_value);
            let crossing = before_time + fraction * (time - before_time);
            if let Some(last) = self.last_crossing {
                self.period = Some(crossing - last);
            }
            self.last_crossing = Some(crossing);
        }
        self.previous = Some((time, value));
    }

    /// The period between the last two upward crossings, `None` until two were seen.
    #[must_use]
    pub fn period(&self) -> Option<f64> {
        self.period
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn measures_the_period_of_a_sampled_sine() {
        let mut meter = UpwardCrossingPeriod::new();
        let period = 2.5;
        for step in 0..=2000 {
            let t = f64::from(step) * 0.01;
            meter.push(t, (core::f64::consts::TAU * (t + 0.123) / period).sin());
        }
        assert!((meter.period().unwrap() - period).abs() < 1e-3);
    }

    #[test]
    fn reports_nothing_before_two_crossings() {
        let mut meter = UpwardCrossingPeriod::new();
        meter.push(0.0, 1.0);
        meter.push(1.0, -1.0);
        meter.push(2.0, 1.0);
        assert_eq!(meter.period(), None);
    }
}
