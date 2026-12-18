//! Numerical and mathematical building blocks shared by the applets.
//!
//! The crate is plain Rust without any browser dependency, so everything in it is tested natively.
//! Applet crates wrap it and expose a small WebAssembly interface.

pub mod math;
pub mod ode;
pub mod signal;
