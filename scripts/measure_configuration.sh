#!/bin/bash

# Script to measure the configurations compared by the dashboard, by running
# measure_configuration.py for each of them: it generates all the files of
# configurations/
#
# Usage: measure_configuration.sh [REVISION_NAME...]
# With revision names, only the configurations of these revisions are
# measured, and the files of the others are left as they are: for instance
# "measure_configuration.sh ox15" after adding that revision.

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
COMPILER_PATCHES_DIR="$PROJECT_ROOT/compiler-patches"
CORPUS_PATCHES_DIR="$PROJECT_ROOT/corpus-patches"
OUTPUT_DIR="$PROJECT_ROOT/configurations"

# The compiler builds are large, and are kept out of the repository
WORK_DIR="$(dirname "$PROJECT_ROOT")/configurations-work"

# The revisions to measure, by their short names: all of them when none is
# given
SELECTED_REVISIONS=("$@")
# The short names of the revisions this script defines
KNOWN_REVISIONS=()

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
# Usage: measure_revision REVISION_NAME REVISION [without-experimental-optimizations]
# The last argument is for a revision that does not have the
# experimental-optimizations parameter: the configuration using it is left out.
measure_revision() {
    KNOWN_REVISIONS+=("$1")
    if [ ${#SELECTED_REVISIONS[@]} -gt 0 ] \
        && [[ " ${SELECTED_REVISIONS[*]} " != *" $1 "* ]]; then
        return
    fi

    measure "$1" "$2" default
    measure "$1" "$2" O3 O3=1
    if [ "$3" != without-experimental-optimizations ]; then
        measure "$1" "$2" O3-experimental-optimizations \
            O3=1 experimental-optimizations=1
    fi
}

echo "Measuring configurations..."
echo "Working directory: $WORK_DIR"
echo "Output directory: $OUTPUT_DIR"
echo ""

# The releases. The compiler has the experimental-optimizations parameter since
# 5.4.0-ox2.
measure_revision ox1 5.4.0-ox1 without-experimental-optimizations
measure_revision ox2 5.4.0-ox2
measure_revision ox3 5.4.0-ox3
measure_revision ox4 5.4.0-ox4
measure_revision ox5 5.4.0-ox5
measure_revision ox6 5.4.0-ox6
measure_revision ox7 5.4.0-ox7
measure_revision ox8 5.4.0-ox8
measure_revision ox9 5.4.0-ox9
measure_revision ox10 5.4.0-ox10
measure_revision ox11 5.4.0-ox11
measure_revision ox12 5.4.0-ox12
measure_revision ox13 5.4.0-ox13
measure_revision ox14 5.4.0-ox14
measure_revision ox15 5.4.0-ox15
measure_revision ox16 5.4.0-ox16
measure_revision ox17 5.4.0-ox17
measure_revision ox18 5.4.0-ox18

# The revision of main merging the emission counters (#8496), after the CFG
# ones (#8453): the first one recording all the counters without a patch. It
# is not part of a release yet.
measure_revision 784b8cf922 784b8cf92201365541c4dd0129051f4d42a12d09

for name in "${SELECTED_REVISIONS[@]}"; do
    if [[ " ${KNOWN_REVISIONS[*]} " != *" $name "* ]]; then
        echo "Error: this script defines no revision named '$name'" >&2
        exit 1
    fi
done

echo "======================================"
echo "Measurements complete!"
echo "======================================"
