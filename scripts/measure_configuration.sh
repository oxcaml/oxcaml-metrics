#!/bin/bash

# Script to measure the configurations compared by the dashboard, by running
# measure_configuration.py for each of them: it generates all the files of
# configurations/

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
COMPILER_PATCHES_DIR="$PROJECT_ROOT/compiler-patches"
CORPUS_PATCHES_DIR="$PROJECT_ROOT/corpus-patches"
OUTPUT_DIR="$PROJECT_ROOT/configurations"

# The compiler builds are large, and are kept out of the repository
WORK_DIR="$(dirname "$PROJECT_ROOT")/configurations-work"

# Measure a configuration of a compiler revision.
# Usage: measure REVISION_NAME REVISION NAME [PARAMETER...]
# REVISION_NAME is a short name for REVISION: the configuration is named
# REVISION_NAME-NAME.
measure() {
    local name="$1-$3"
    local revision="$2"
    shift 3

    local parameter_options=()
    local parameter
    for parameter in "$@"; do
        parameter_options+=(--parameter "$parameter")
    done

    echo "Measuring: $name"

    # Each revision has a patch making it record the counters, and one making
    # the corpus compile with it. The corpus also enables optimizations in its
    # build files: removing them leaves that choice to the parameters of the
    # configuration.
    python3 "$SCRIPT_DIR/measure_configuration.py" \
        --name "$name" \
        --revision "$revision" \
        --compiler-patch "$COMPILER_PATCHES_DIR/$revision.patch" \
        "${parameter_options[@]}" \
        --corpus-patch "$CORPUS_PATCHES_DIR/no-optimization-flags.patch" \
        --corpus-patch "$CORPUS_PATCHES_DIR/$revision.patch" \
        --work-dir "$WORK_DIR" \
        --output-dir "$OUTPUT_DIR"

    echo "  ✓ Done"
    echo ""
}

# Measure the configurations of a compiler revision.
# Usage: measure_revision REVISION_NAME REVISION
measure_revision() {
    measure "$1" "$2" default
    measure "$1" "$2" O3 O3=1
    measure "$1" "$2" O3-experimental-optimizations \
        O3=1 experimental-optimizations=1
}

echo "Measuring configurations..."
echo "Working directory: $WORK_DIR"
echo "Output directory: $OUTPUT_DIR"
echo ""

# The releases
measure_revision ox16 5.4.0-ox16
measure_revision ox17 5.4.0-ox17
measure_revision ox18 5.4.0-ox18

# The revision of main merging the emission counters (#8496), after the CFG
# ones (#8453): the first one recording all the counters without a patch. It
# is not part of a release yet.
measure_revision 784b8cf922 784b8cf92201365541c4dd0129051f4d42a12d09

echo "======================================"
echo "Measurements complete!"
echo "======================================"
