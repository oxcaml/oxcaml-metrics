// Comparison of two configurations, counter by counter
class CodegenComparisonView {
    constructor(data) {
        this.data = data;
    }

    // Display the selection, and return whether it has data
    render(baselineName, comparedName, pkg) {
        const baseline = this.data.configurations.get(baselineName);
        const compared = this.data.configurations.get(comparedName);
        const tableHead = document.getElementById('comparisonTableHead');
        const tableBody = document.getElementById('comparisonTableBody');
        const summary = document.getElementById('comparison-summary');
        let hasData = false;

        // Clear old rows even when the new selection is empty
        tableHead.innerHTML = '';
        tableBody.innerHTML = '';
        summary.innerHTML = '';

        if (baseline && compared) {
            summary.appendChild(this.createSummary('Baseline', baseline));
            summary.appendChild(this.createSummary('Compared', compared));
            tableHead.appendChild(this.createHeaderRow(baseline, compared));

            this.data.categories.forEach(category => {
                // The counters that at least one of the configurations reports
                const rows = category.counters
                    .map(counter => ({
                        counter: counter,
                        baselineValue: this.data.value(baseline, counter, pkg),
                        comparedValue: this.data.value(compared, counter, pkg)
                    }))
                    .filter(row => row.baselineValue !== null || row.comparedValue !== null);

                if (rows.length > 0) {
                    tableBody.appendChild(this.createCategoryRow(category));
                    rows.forEach(row => tableBody.appendChild(this.createCounterRow(row)));
                    hasData = true;
                }
            });
        }

        showMetricData('comparison', hasData);
        return hasData;
    }

    // What a configuration is: its compiler revision and its parameters
    createSummary(role, configuration) {
        const revision = this.data.revisionOf(configuration);
        const paragraph = document.createElement('p');
        paragraph.className = 'configuration-summary';

        const name = document.createElement('strong');
        name.textContent = `${role}: ${configuration.name}`;
        paragraph.appendChild(name);
        paragraph.appendChild(document.createTextNode(' — revision '));
        paragraph.appendChild(createRevisionLink(revision, revision.label));
        paragraph.appendChild(document.createTextNode(
            ` (commit ${configuration.compilerCommitHash.substring(0, 8)})`
            + `, parameters: ${configuration.parameters || 'none'}`
            + `, measured ${configuration.timestamp}`));
        return paragraph;
    }

    createHeaderRow(baseline, compared) {
        const row = document.createElement('tr');
        ['Counter', baseline.name, compared.name, 'Difference', 'Change (%)'].forEach(text => {
            const cell = document.createElement('th');
            cell.textContent = text;
            row.appendChild(cell);
        });
        return row;
    }

    createCategoryRow(category) {
        const row = document.createElement('tr');
        row.className = 'category-row';

        const cell = document.createElement('td');
        cell.colSpan = 5;
        cell.textContent = category.label;
        row.appendChild(cell);
        return row;
    }

    // The values of a counter and the change from the baseline, coloring the row
    createCounterRow({ counter, baselineValue, comparedValue }) {
        const change = codegenChange(comparedValue, baselineValue);
        const row = document.createElement('tr');
        row.className = change ? change.changeClass : 'neutral';

        [
            counter,
            formatCount(baselineValue),
            formatCount(comparedValue),
            change ? formatDifference(change.difference) : '—',
            change ? formatPercent(change.percent) : '—'
        ].forEach(text => {
            const cell = document.createElement('td');
            cell.textContent = text;
            row.appendChild(cell);
        });
        return row;
    }
}
