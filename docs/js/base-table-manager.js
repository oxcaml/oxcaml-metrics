class BaseTableManager {
    constructor(config) {
        this.tableBody = null;
        this.notesLoader = null;
        this.config = config;
        // config should contain:
        // - tableBodyId: ID of tbody element
        // - dataKey: 'extensions' or 'counters' (name of the field)
        // - changeThreshold: (optional) percentage threshold for coloring rows, default 2.5
        this.changeThreshold = config.changeThreshold || 2.5;
    }

    createTable(processedData, notesLoader) {
        this.notesLoader = notesLoader;
        this.tableBody = document.getElementById(this.config.tableBodyId);

        if (!this.tableBody) {
            console.error(`Table body element '${this.config.tableBodyId}' not found`);
            return;
        }

        if (!processedData || !processedData.processed || !processedData.processed.data) {
            console.error('Invalid data structure:', processedData);
            return;
        }

        const { data } = processedData.processed;
        const dataKey = this.config.dataKey;
        const columns = this.comparisonColumns(processedData);

        // Clear existing content
        this.tableBody.innerHTML = '';

        if (!data || data.length === 0) {
            console.warn(`No data to display in table for ${dataKey}`);
            return;
        }

        // Iterate through data and create rows
        data.forEach((entry, index) => {
            const row = document.createElement('tr');

            // Calculate, for each column, the percentage change from previous entry
            const prevEntry = index > 0 ? data[index - 1] : null;
            const changes = columns.map(column => this.calculateChange(column, entry, prevEntry));

            // Show the PRs associated with this measurement. The previous
            // displayed measurement may be further back when history is filtered.
            const prCell = document.createElement('td');
            prCell.title = `Measured commit ${this.shortCommit(entry.commit_hash)}`;
            const prNumbers = this.prNumbersForEntry(entry);
            prNumbers.forEach((prNumber, prIndex) => {
                if (prIndex > 0) {
                    prCell.appendChild(document.createTextNode(', '));
                }
                const link = document.createElement('a');
                link.href = `https://github.com/oxcaml/oxcaml/pull/${prNumber}`;
                link.textContent = `#${prNumber}`;
                link.target = '_blank';
                prCell.appendChild(link);
            });

            // Create change percentage cells
            const changeCells = changes.map(({ changePercent }) => {
                const changeCell = document.createElement('td');
                if (changePercent === null) {
                    changeCell.textContent = '—';
                } else {
                    const sign = changePercent >= 0 ? '+' : '';
                    changeCell.textContent = `${sign}${changePercent.toFixed(2)}%`;
                }
                return changeCell;
            });
            this.applyChangeClasses(row, changeCells, changes);

            // Create note cell
            const noteCell = document.createElement('td');
            const note = this.notesLoader ? this.notesLoader.getNote(entry.pr_number) : null;
            noteCell.textContent = note || '—';

            row.appendChild(prCell);
            changeCells.forEach(changeCell => row.appendChild(changeCell));
            row.appendChild(noteCell);

            this.tableBody.appendChild(row);

            // Check if this PR has a version tag
            if (this.notesLoader && this.notesLoader.versionTags) {
                const versionTags = this.findVersionTagsForPR(entry.pr_number);
                if (versionTags.length > 0) {
                    const versionRow = this.createVersionTagRow(versionTags, columns.length + 2);
                    this.tableBody.appendChild(versionRow);
                }
            }
        });
    }

    findVersionTagsForPR(prNumber) {
        if (!this.notesLoader || !this.notesLoader.versionTags) {
            return [];
        }

        return Array.from(this.notesLoader.versionTags)
            .filter(([, taggedPR]) => String(taggedPR) === String(prNumber))
            .map(([versionTag]) => versionTag);
    }

    createVersionTagRow(versionTags, columnCount) {
        const row = document.createElement('tr');
        row.className = 'version-tag-row';

        // Create a single cell that spans all columns
        const cell = document.createElement('td');
        cell.colSpan = columnCount;
        cell.style.textAlign = 'center';
        cell.style.fontWeight = 'bold';

        cell.appendChild(document.createTextNode(versionTags.length === 1 ? 'Version: ' : 'Versions: '));
        versionTags.forEach((versionTag, index) => {
            if (index > 0) {
                cell.appendChild(document.createTextNode(', '));
            }
            const link = document.createElement('a');
            link.href = `https://github.com/oxcaml/oxcaml/tree/${versionTag}`;
            link.textContent = versionTag;
            link.target = '_blank';
            link.style.color = 'inherit';
            link.style.textDecoration = 'none';
            cell.appendChild(link);
        });
        row.appendChild(cell);

        return row;
    }

    // Columns comparing each entry with the previous displayed one
    // Can be overridden by subclasses to compare several values
    comparisonColumns(processedData) {
        return [{ value: (entry) => this.calculateComparisonValue(entry) }];
    }

    // Percentage change of a column from the previous entry, with the class
    // used to color it. There is no change when either value is unavailable.
    calculateChange(column, entry, prevEntry) {
        const value = column.value(entry);
        const prevValue = prevEntry ? column.value(prevEntry) : null;

        if (value === null || !(prevValue > 0)) {
            return { changePercent: null, changeClass: 'neutral' };
        }

        const changePercent = ((value - prevValue) / prevValue) * 100;
        let changeClass = 'neutral';
        if (changePercent > this.changeThreshold) {
            changeClass = 'positive';
        } else if (changePercent < -this.changeThreshold) {
            changeClass = 'negative';
        }
        return { changePercent, changeClass };
    }

    // Color the row after its change
    // Can be overridden by subclasses with several comparison columns
    applyChangeClasses(row, changeCells, changes) {
        row.className = changes[0].changeClass;
    }

    // Calculate the value to use for comparison between PRs
    // Can be overridden by subclasses to customize comparison logic
    calculateComparisonValue(entry) {
        const dataKey = this.config.dataKey;
        // Default: sum all values
        return Array.from(entry[dataKey].values()).reduce((sum, value) => sum + value, 0);
    }

    prNumbersForEntry(entry) {
        const prNumbers = entry.pr_numbers || entry.pr_number || '';
        return String(prNumbers)
            .split('/')
            .map(prNumber => prNumber.trim())
            .filter(prNumber => prNumber.length > 0);
    }

    shortCommit(commitHash) {
        return commitHash ? commitHash.substring(0, 8) : 'unknown';
    }
}
