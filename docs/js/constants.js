// Shared constants for the dashboard

// Phase name mapping for compiler phases
// Maps internal phase names to display names
const PHASE_NAME_MAP = {
    '<all>': 'all',
    'parsing': 'parsing',
    'typing': 'typing',
    'generate/flambda2': 'flambda2',
    'generate/compile_phrases/cfg': 'CFG',
    'generate/assemble': 'assemble'
};

// Function to map a phase name to its display name
function mapPhaseName(phaseName) {
    return PHASE_NAME_MAP[phaseName] || phaseName;
}

// Counter categories for the Counters tab. Each one groups counters with a
// similar unit and amplitude, so that they can share a chart axis.
const COUNTER_CATEGORIES = [
    { id: 'instructions', label: 'Instructions', counters: ['instruction'] },
    { id: 'blocks', label: 'Blocks', counters: ['block', 'cond_branch'] },
    { id: 'moves', label: 'Moves, spills and reloads', counters: ['move', 'reload', 'spill'] },
    { id: 'stack-slots', label: 'Stack slots', counters: ['stack_slot', 'stack_slot_bytes'] },
    { id: 'functions', label: 'Functions', counters: ['function', 'function_with_stack_slot'] },
    { id: 'miscellaneous', label: 'Miscellaneous', counters: ['stack_operand_read', 'stack_operand_write', 'switch'] }
];

// Category selected when the page loads
const DEFAULT_COUNTER_CATEGORY = 'moves';
