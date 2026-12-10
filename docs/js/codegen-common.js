// Constants and helpers shared by the views of the code generation dashboard

// Counter categories, each one grouping related counters. A counter of the
// data that no category lists is displayed in an additional category.
const CODEGEN_COUNTER_CATEGORIES = [
    { id: 'instructions', label: 'Instructions', counters: ['instruction', 'emitted_instruction', 'emitted_instruction_out_of_line'] },
    { id: 'blocks', label: 'Blocks and jumps', counters: ['block', 'cond_branch', 'emitted_cond_jump', 'emitted_jump', 'emitted_indirect_jump'] },
    { id: 'calls', label: 'Calls', counters: ['emitted_call', 'emitted_indirect_call'] },
    { id: 'moves', label: 'Moves, loads, spills and reloads', counters: ['move', 'load', 'spill', 'reload'] },
    { id: 'stack-slots', label: 'Stack slots', counters: ['stack_slot', 'stack_slot_bytes'] },
    { id: 'functions', label: 'Functions', counters: ['function', 'function_with_stack_slot'] },
    { id: 'miscellaneous', label: 'Miscellaneous', counters: ['switch', 'emitted_cmov'] }
];

// Category selected when the page loads
const DEFAULT_CODEGEN_COUNTER_CATEGORY = 'moves';

// Category of the counters that CODEGEN_COUNTER_CATEGORIES does not list
const OTHER_COUNTER_CATEGORY = { id: 'other', label: 'Other' };

// Counters of the data that the page does not display, in any category.
// CR-soon aide for xclerc: revisit whether these four counters should stay
// hidden. The configurations still measure them: only the page ignores them.
const CODEGEN_HIDDEN_COUNTERS = [
    'block_duplicate_spill',
    'block_duplicate_reload',
    'stack_operand_read',
    'stack_operand_write'
];

// Variants compared when the page loads, for the last revision measured with both
const DEFAULT_COMPARISON_BASELINE_VARIANT = 'O3';
const DEFAULT_COMPARISON_COMPARED_VARIANT = 'O3-experimental-optimizations';

// Changes beyond this percentage are colored
const CODEGEN_CHANGE_THRESHOLD = 1.0;

// The axis of the normalized chart covers at least this percentage on each
// side of 100%, so that small changes do not look like large ones
const CODEGEN_NORMALIZED_AXIS_MARGIN = 5;

// Value of a package selector standing for all the packages
const ALL_PACKAGES = '';

// Colors of the counters of a category, in order
const CODEGEN_COLORS = ['#e74c3c', '#3498db', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c'];

function codegenColor(index) {
    if (index < CODEGEN_COLORS.length) {
        return CODEGEN_COLORS[index];
    }
    const hue = (index * 137.508) % 360; // Golden angle approximation
    return `hsl(${hue}, 70%, 50%)`;
}

// Change from a previous value to a value: the difference, the percentage,
// and the class coloring it. There is none when either value is unavailable.
function codegenChange(value, previousValue) {
    if (value === null || previousValue === null) {
        return null;
    }

    const difference = value - previousValue;
    // There is no percentage of a previous value of zero, unless it is unchanged
    let percent = null;
    if (previousValue > 0) {
        percent = (difference / previousValue) * 100;
    } else if (difference === 0) {
        percent = 0;
    }

    // Without a percentage, any change is beyond the threshold
    let changeClass = 'neutral';
    if (percent === null ? difference > 0 : percent > CODEGEN_CHANGE_THRESHOLD) {
        changeClass = 'positive';
    } else if (percent === null ? difference < 0 : percent < -CODEGEN_CHANGE_THRESHOLD) {
        changeClass = 'negative';
    }
    return { difference, percent, changeClass };
}

function formatCount(value) {
    return value === null ? '—' : value.toLocaleString('en-US');
}

function formatDifference(difference) {
    return `${difference > 0 ? '+' : ''}${difference.toLocaleString('en-US')}`;
}

function formatPercent(percent) {
    if (percent === null) {
        return '—';
    }
    return `${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%`;
}

// Page of a revision of the compiler, on GitHub
function revisionUrl(revision) {
    return `https://github.com/oxcaml/oxcaml/tree/${revision.compilerRevision}`;
}

// Link to a revision of the compiler, displayed as the given text
function createRevisionLink(revision, text) {
    const link = document.createElement('a');
    link.href = revisionUrl(revision);
    link.textContent = text;
    link.target = '_blank';
    return link;
}
