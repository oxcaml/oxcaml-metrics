class CounterDataProcessor extends BaseDataProcessor {
    constructor(rawData, categoryId) {
        const category = COUNTER_CATEGORIES.find(category => category.id === categoryId);
        const countersToTrack = category ? category.counters : [];

        // Use distinct colors for counters
        const counterColors = [
            '#e74c3c', // Red for first counter
            '#3498db', // Blue for second counter
            '#2ecc71', // Green for third counter
            '#f39c12', // Orange for fourth counter
            '#9b59b6', // Purple for fifth counter
            '#1abc9c'  // Teal for sixth counter
        ];

        super(rawData, {
            dataKey: 'counters',
            filterFn: (row) => row.kind === 'counter' && countersToTrack.includes(row.name),
            colorPalette: counterColors,
            // A counter that the compiler does not report is unavailable, not zero
            missingValue: null
        });
    }

    // Override getSummaryStats to provide counter-specific field names
    getSummaryStats() {
        const stats = super.getSummaryStats();
        if (!stats) {
            return null;
        }

        return {
            totalCounters: stats.totalItems,
            totalCount: stats.total,
            latestCommit: stats.latestCommit,
            latestPrNumber: stats.latestPrNumber,
            latestTimestamp: stats.latestTimestamp,
            dataPoints: stats.dataPoints
        };
    }
}
