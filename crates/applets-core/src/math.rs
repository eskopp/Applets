//! Special functions and unit conversions.

use core::f64::consts::PI;

/// Converts degrees to radians.
#[must_use]
pub fn to_radians(degrees: f64) -> f64 {
    degrees * PI / 180.0
}

/// Converts radians to degrees.
#[must_use]
pub fn to_degrees(radians: f64) -> f64 {
    radians * 180.0 / PI
}

/// Complete elliptic integral of the first kind `K(k)` for the modulus `k`, computed with the
/// arithmetic-geometric mean.
///
/// `K(0) = pi / 2` and `K` grows without bound for `k -> 1`. Returns infinity for `k = 1` and
/// `None` for a modulus outside `[0, 1]` or not a number.
#[must_use]
pub fn complete_elliptic_k(k: f64) -> Option<f64> {
    if !(0.0..=1.0).contains(&k) {
        return None;
    }
    if k >= 1.0 {
        return Some(f64::INFINITY);
    }
    let mut a = 1.0_f64;
    let mut b = (1.0 - k * k).sqrt();
    while (a - b).abs() > 1e-15 * a {
        (a, b) = (f64::midpoint(a, b), (a * b).sqrt());
    }
    Some(PI / (2.0 * a))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn elliptic_k_is_pi_over_two_for_a_zero_modulus() {
        assert!((complete_elliptic_k(0.0).unwrap() - PI / 2.0).abs() < 1e-14);
    }

    #[test]
    fn elliptic_k_matches_tabulated_values() {
        // Abramowitz and Stegun, table 17.1, given for the parameter m = k^2.
        let half = complete_elliptic_k(0.5_f64.sqrt()).unwrap();
        assert!((half - 1.854_074_677_301_371_9).abs() < 1e-12);
        let nine_tenths = complete_elliptic_k(0.9_f64.sqrt()).unwrap();
        assert!((nine_tenths - 2.578_092_113_348_173_3).abs() < 1e-12);
    }

    #[test]
    fn elliptic_k_diverges_at_one_and_rejects_invalid_moduli() {
        assert_eq!(complete_elliptic_k(1.0), Some(f64::INFINITY));
        assert_eq!(complete_elliptic_k(1.1), None);
        assert_eq!(complete_elliptic_k(-0.1), None);
        assert_eq!(complete_elliptic_k(f64::NAN), None);
    }

    #[test]
    fn angle_conversions_round_trip() {
        assert!((to_radians(180.0) - PI).abs() < 1e-15);
        assert!((to_degrees(PI / 2.0) - 90.0).abs() < 1e-13);
        assert!((to_degrees(to_radians(37.5)) - 37.5).abs() < 1e-13);
    }
}
