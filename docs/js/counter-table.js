class CounterTableManager extends BaseTableManager {
    constructor() {
        super({
            tableBodyId: 'counterDataTableBody',
            dataKey: 'counters'
        });
    }

    createTable(processedData, notesLoader) {
        this.createHeader(this.comparisonColumns(processedData));
        super.createTable(processedData, notesLoader);
    }

    // Override to compare each displayed counter on its own
    comparisonColumns(processedData) {
        return processedData.processed.counters.map(counter => ({
            label: `${counter} (%)`,
            value: (entry) => entry.counters.get(counter)
        }));
    }

    // Override to color each change on its own: counters can move in opposite directions
    applyChangeClasses(row, changeCells, changes) {
        row.className = 'neutral';
        changeCells.forEach((changeCell, index) => {
            changeCell.className = `change ${changes[index].changeClass}`;
        });
    }

    // The header has one change column per displayed counter
    createHeader(columns) {
        const tableHead = document.getElementById('counterDataTableHead');
        const row = document.createElement('tr');

        const addHeaderCell = (text, className) => {
            const cell = document.createElement('th');
            cell.textContent = text;
            cell.className = className;
            row.appendChild(cell);
        };

        addHeaderCell('PR #(s)', '');
        columns.forEach(column => addHeaderCell(column.label, 'change'));
        addHeaderCell('Note', '');

        tableHead.innerHTML = '';
        tableHead.appendChild(row);
    }
}
