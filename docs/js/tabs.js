// Show the sections of a tab, or its empty state when it has no data
function showMetricData(tabId, hasData) {
    const tab = document.getElementById(tabId);
    tab.querySelectorAll('.chart-section').forEach(section => {
        section.hidden = !hasData;
    });
    tab.querySelector('.empty-state').hidden = hasData;
}

// Tab switching functionality
document.addEventListener('DOMContentLoaded', function() {
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const targetTab = button.getAttribute('data-tab');

            // Remove active class from all buttons and contents
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));

            // Add active class to clicked button and corresponding content
            button.classList.add('active');
            document.getElementById(targetTab).classList.add('active');
        });
    });
});
