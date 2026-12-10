// Show the sections of a tab, or its empty state when it has no data
function showMetricData(tabId, hasData) {
    const tab = document.getElementById(tabId);
    tab.querySelectorAll('.chart-section').forEach(section => {
        section.hidden = !hasData;
    });
    tab.querySelector('.empty-state').hidden = hasData;
}

// Make a tab the visible one, and return whether the page has such a tab
function selectTab(tabId) {
    const tabButtons = Array.from(document.querySelectorAll('.tab-button'));
    const tabContents = document.querySelectorAll('.tab-content');
    const button = tabButtons.find(btn => btn.getAttribute('data-tab') === tabId);

    if (!button) {
        return false;
    }

    // Remove active class from all buttons and contents
    tabButtons.forEach(btn => btn.classList.remove('active'));
    tabContents.forEach(content => content.classList.remove('active'));

    // Add active class to the button of the tab and corresponding content
    button.classList.add('active');
    document.getElementById(tabId).classList.add('active');
    return true;
}

// Tab switching functionality
document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.tab-button').forEach(button => {
        button.addEventListener('click', () => {
            const tabId = button.getAttribute('data-tab');

            selectTab(tabId);
            // Let the page react to a tab chosen by the user
            document.dispatchEvent(new CustomEvent('tabchange', { detail: tabId }));
        });
    });
});
