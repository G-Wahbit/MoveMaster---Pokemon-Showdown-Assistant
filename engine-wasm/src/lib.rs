//! MoveMaster's in-browser search: poke-engine's MCTS behind two small functions.
use poke_engine::engine::state::MoveChoice;
use poke_engine::mcts::perform_mcts;
use poke_engine::state::{Side, State};
use std::time::Duration;
use wasm_bindgen::prelude::*;

fn choice_name(side: &Side, c: &MoveChoice) -> String {
    match c {
        MoveChoice::Switch(_) => format!("switch {}", c.to_string(side)),
        _ => c.to_string(side),
    }
}

fn quote(s: &str) -> String {
    format!("\"{}\"", s.replace('\\', "\\\\").replace('"', "\\\""))
}

/// Runs MCTS for side one on a serialized state and returns JSON:
/// {"iterations":n,"s1":[{"c":"move","v":visits,"s":score}],"s2":[...]}
#[wasm_bindgen]
pub fn search(state: &str, ms: u32, iterations: u32) -> String {
    let mut state = State::deserialize(state);
    let (s1, s2) = state.root_get_all_options();
    // A side with nothing to choose (every Pokémon fainted) has no search: answer empty instead of crashing
    if s1.is_empty() || s2.is_empty() {
        return "{\"iterations\":0,\"s1\":[],\"s2\":[],\"error\":\"no options\"}".to_string();
    }
    let iterations = if s1.len() <= 1 { 100 } else { iterations };
    let r = perform_mcts(&mut state, s1, s2, Duration::from_millis(ms as u64), iterations);
    let side = |list: &Vec<poke_engine::mcts::MctsSideResult>, s: &Side| {
        list.iter()
            .map(|o| format!("{{\"c\":{},\"v\":{},\"s\":{}}}", quote(&choice_name(s, &o.move_choice)), o.visits, o.total_score))
            .collect::<Vec<_>>()
            .join(",")
    };
    format!(
        "{{\"iterations\":{},\"s1\":[{}],\"s2\":[{}]}}",
        r.iteration_count,
        side(&r.s1, &state.side_one),
        side(&r.s2, &state.side_two)
    )
}

/// Parses a state and serializes it again, so MoveMaster can check what the engine understood.
#[wasm_bindgen]
pub fn normalize(state: &str) -> String {
    State::deserialize(state).serialize()
}
