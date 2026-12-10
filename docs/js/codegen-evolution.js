// Evolution of the counters of a category from one compiler revision to the
// next, for a variant
class CodegenEvolutionView {
    constructor(data) {
        this.data = data;
        this.rawChart = null;
        this.normalizedChart = null;
    }

    // Display the selection, and return whether it has data
    render(variant, categoryId, pkg) {
        const category = this.data.categories.find(category => category.id === categoryId);

        // One point per revision measured with the variant
        const points = this.data.revisions
            .map(revision => ({
                revision: revision,
                configuration: this.data.configuration(revision.name, variant)
            }))
            .filter(point => point.configuration !== null);

        // One series per counter that at least one of these revisions reports
        const series = (category ? category.counters : [])
            .map(counter => ({
                counter: counter,
                values: points.map(point => this.data.value(point.configuration, counter, pkg))
            }))
            .filter(({ values }) => values.some(value => value !== null));
        const hasData = series.length > 0;

        // Clear old charts and rows even when the new selection is empty
        this.destroyCharts();
        this.createTable(points, series);
        showMetricData('evolution', hasData);
        if (hasData) {
            this.createCharts(points, series);
        }
        return hasData;
    }

    createCharts(points, series) {
        this.rawChart = this.createChart('evolutionRawChart', points, series, {
            title: 'Counter Values by Compiler Revision',
            yAxisLabel: 'Counter Value',
            yAxisRange: { beginAtZero: true },
            formatValue: formatCount
        });

        // The changes between revisions are small. An axis starting at zero
        // would hide them, and an axis fitted to the values would magnify
        // them: the axis covers a fixed range around 100%, and extends
        // beyond it only as far as the values require.
        this.normalizedChart = this.createChart('evolutionNormalizedChart', points, this.normalize(series), {
            title: 'Counter Trends (Normalized to First Non-Zero Value)',
            yAxisLabel: 'Relative Count (%)',
            yAxisRange: {
                suggestedMin: 100 - CODEGEN_NORMALIZED_AXIS_MARGIN,
                suggestedMax: 100 + CODEGEN_NORMALIZED_AXIS_MARGIN
            },
            formatValue: value => `${value.toFixed(2)}%`
        });
    }

    // Express each series as a percentage of its first positive value,
    // leaving missing values missing
    normalize(series) {
        return series.map(({ counter, values }) => {
            // Without a positive value, use 1 to avoid a division by zero
            const baseline = values.find(value => value > 0) || 1;
            return {
                counter: counter,
                values: values.map(value => value === null ? null : (value / baseline) * 100)
            };
        });
    }

    createChart(canvasId, points, series, options) {
        const ctx = document.getElementById(canvasId).getContext('2d');

        return new Chart(ctx, {
            type: 'line',
            data: {
                labels: points.map(point => point.revision.name),
                datasets: series.map(({ counter, values }, index) => ({
                    label: counter,
                    data: values,
                    borderColor: codegenColor(index),
                    backgroundColor: codegenColor(index),
                    borderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    fill: false,
                    tension: 0.1
                }))
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: 'Compiler Revision (click to open)'
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: options.yAxisLabel
                        },
                        ...options.yAxisRange
                    }
                },
                plugins: {
                    title: {
                        display: true,
                        text: options.title
                    },
                    legend: {
                        display: true,
                        position: 'top'
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                        callbacks: {
                            title: (tooltipItems) => this.tooltipTitle(points[tooltipItems[0].dataIndex]),
                            label: (context) => {
                                const label = context.dataset.label || '';
                                return `${label}: ${options.formatValue(context.parsed.y)}`;
                            }
                        }
                    }
                },
                interaction: {
                    mode: 'index',
                    intersect: false
                },
                onClick: (event, activeElements) => {
                    if (activeElements.length > 0) {
                        const { revision } = points[activeElements[0].index];
                        window.open(revisionUrl(revision), '_blank');
                    }
                }
            }
        });
    }

    tooltipTitle({ revision, configuration }) {
        return `Revision: ${revision.label}\nCommit: ${revision.compilerCommitHash.substring(0, 8)}\n${configuration.timestamp}`;
    }

    // One row per revision and one column per counter: its value, and its
    // change from the previous revision, colored on its own
    createTable(points, series) {
        const tableHead = document.getElementById('evolutionTableHead');
        const tableBody = document.getElementById('evolutionTableBody');
        tableHead.innerHTML = '';
        tableBody.innerHTML = '';

        if (series.length === 0) {
            return;
        }

        const headerRow = document.createElement('tr');
        ['Revision', ...series.map(({ counter }) => counter)].forEach(text => {
            const cell = document.createElement('th');
            cell.textContent = text;
            headerRow.appendChild(cell);
        });
        tableHead.appendChild(headerRow);

        points.forEach((point, index) => {
            const row = document.createElement('tr');
            row.className = 'neutral';

            const revisionCell = document.createElement('td');
            revisionCell.title = this.tooltipTitle(point);
            revisionCell.appendChild(createRevisionLink(point.revision, point.revision.name));
            row.appendChild(revisionCell);

            series.forEach(({ values }) => {
                const cell = document.createElement('td');
                cell.textContent = formatCount(values[index]);

                if (values[index] !== null) {
                    const change = index > 0 ? codegenChange(values[index], values[index - 1]) : null;
                    const detail = document.createElement('span');
                    detail.className = 'change-detail';
                    detail.textContent = change
                        ? `${formatDifference(change.difference)} (${formatPercent(change.percent)})`
                        : '—';
                    cell.appendChild(detail);
                    cell.className = change ? change.changeClass : 'neutral';
                }
                row.appendChild(cell);
            });

            tableBody.appendChild(row);
        });
    }

    destroyCharts() {
        if (this.rawChart) {
            this.rawChart.destroy();
            this.rawChart = null;
        }
        if (this.normalizedChart) {
            this.normalizedChart.destroy();
            this.normalizedChart = null;
        }
    }
}
