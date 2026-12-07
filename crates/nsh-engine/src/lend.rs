//! The engine's state lent to JS while JS runs, for `ref.measureNow()` and
//! `ref.resolvedStyle()`.
//!
//! The engine calls JS with its state borrowed mutably (an event's
//! dispatch, a timer, a reply): JS cannot reach the core then. A
//! synchronous measurement must apply what JS queued and lay it out before
//! returning, so the engine lends the state for the length of each call
//! into JS ([`Lend::run`]): the caller hands its `&mut` over and cannot use
//! it until the call returns, and the measurement, made from inside that
//! call, is its only user meanwhile ([`Lend::read`]).

use std::{cell::Cell, ptr::NonNull};

use nsh_core::{JsonValue, NodeId, Op, ReadNow};

/// What JS can ask of the lent state.
pub(crate) trait LayOut {
    /// Applies the ops taken before `ops` and not applied yet, then `ops`,
    /// lays the result out ([`nsh_core::Core::lay_out_now`]) and reads
    /// `what` of node `id` ([`nsh_core::Core::read_now`]).
    fn read_now(&mut self, ops: Vec<Op>, id: NodeId, what: ReadNow) -> Option<JsonValue>;
}

/// The state lent to the JS running now, if any.
#[derive(Default)]
pub(crate) struct Lend(Cell<Option<NonNull<dyn LayOut>>>);

impl Lend {
    /// Runs `f`, a call into JS, with `state` lent to it.
    pub(crate) fn run<R>(&self, state: &mut (dyn LayOut + 'static), f: impl FnOnce() -> R) -> R {
        // A nested call (JS calling into the engine calling JS) lends the
        // same state again; the outer lend is back once it returns.
        struct Restore<'a>(&'a Lend, Option<NonNull<dyn LayOut>>);
        impl Drop for Restore<'_> {
            fn drop(&mut self) {
                self.0.0.set(self.1);
            }
        }
        let _restore = Restore(self, self.0.replace(Some(NonNull::from(state))));
        f()
    }

    /// Reads `what` of node `id` after applying `ops`, with the lent state;
    /// `ops` back when no state is lent (JS runs outside an engine call:
    /// the caller keeps them queued) or a read is under way.
    pub(crate) fn read(
        &self,
        ops: Vec<Op>,
        id: NodeId,
        what: ReadNow,
    ) -> Result<Option<JsonValue>, Vec<Op>> {
        // Taken while it reads: the read runs no JS, and a reentry would
        // alias the state.
        let Some(state) = self.0.take() else {
            return Err(ops);
        };
        // SAFETY: `run` made `state` from a `&mut` its caller handed over
        // for the call into JS this runs inside of (the lend is cleared
        // when that call returns, by `Restore`), so the state is alive and
        // nothing else uses it until then; taking it out of the cell keeps
        // this the only use.
        let read = unsafe { (*state.as_ptr()).read_now(ops, id, what) };
        self.0.set(Some(state));
        Ok(read)
    }
}
