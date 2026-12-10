// Replace the options of a selector, each one given as { value, label }
function fillSelect(select, options, selectedValue) {
    select.innerHTML = '';
    options.forEach(({ value, label }) => {
        const selected = value === selectedValue;
        select.add(new Option(label, value, selected, selected));
    });
}

// The selection that the fragment of the URL describes: a tab, then the
// values of its selectors, as in '#comparison?baseline=ox17-O3&compared=ox18-O3'
function selectionOfUrl() {
    const fragment = window.location.hash.substring(1);
    const separator = fragment.indexOf('?');

    if (separator < 0) {
        return { tab: fragment, parameters: new URLSearchParams() };
    }
    return {
        tab: fragment.substring(0, separator),
        parameters: new URLSearchParams(fragment.substring(separator + 1))
    };
}

document.addEventListener('DOMContentLoaded', async () => {
    const dataLoader = new DataLoader('configurations');
    const evolutionVariant = document.getElementById('evolution-variant');
    const evolutionCategory = document.getElementById('evolution-category');
    const evolutionPackage = document.getElementById('evolution-package');
    const comparisonBaseline = document.getElementById('comparison-baseline');
    const comparisonCompared = document.getElementById('comparison-compared');
    const comparisonPackage = document.getElementById('comparison-package');

    // The selectors of each tab, by the name of their parameter in the URL
    const selectors = {
        evolution: {
            variant: evolutionVariant,
            category: evolutionCategory,
            package: evolutionPackage
        },
        comparison: {
            baseline: comparisonBaseline,
            compared: comparisonCompared,
            package: comparisonPackage
        }
    };

    // Describe a tab and the values of its selectors in the URL, so that
    // sharing the URL shares what the tab displays. An empty value, such as
    // the one standing for all the packages, is left out.
    function writeSelectionToUrl(tab) {
        const parameters = new URLSearchParams();
        Object.entries(selectors[tab]).forEach(([name, select]) => {
            if (select.value !== '') {
                parameters.set(name, select.value);
            }
        });

        const query = parameters.toString();
        history.replaceState(null, '', query ? `#${tab}?${query}` : `#${tab}`);
    }

    // Show the tab of the URL without waiting for the data
    selectTab(selectionOfUrl().tab);
    document.addEventListener('tabchange', event => writeSelectionToUrl(event.detail));

    try {
        const data = new CodegenData(await dataLoader.initialize());
        if (data.configurations.size === 0) {
            throw new Error('No configuration found in the loaded data');
        }

        const packageOptions = [
            { value: ALL_PACKAGES, label: 'All packages' },
            ...data.packages.map(pkg => ({ value: pkg, label: pkg }))
        ];

        fillSelect(evolutionVariant,
            data.variants.map(variant => ({ value: variant, label: variant })), data.variants[0]);
        fillSelect(evolutionCategory,
            data.categories.map(category => ({ value: category.id, label: category.label })),
            DEFAULT_CODEGEN_COUNTER_CATEGORY);
        fillSelect(evolutionPackage, packageOptions, ALL_PACKAGES);

        // Compare by default the two default variants of the last revision
        // measured with both. Without such a revision, each selector keeps
        // its first option.
        const defaultComparison = data.revisions
            .map(revision => ({
                baseline: data.configuration(revision.name, DEFAULT_COMPARISON_BASELINE_VARIANT),
                compared: data.configuration(revision.name, DEFAULT_COMPARISON_COMPARED_VARIANT)
            }))
            .filter(({ baseline, compared }) => baseline !== null && compared !== null)
            .pop();
        const configurationOptions = data.orderedConfigurations().map(
            configuration => ({ value: configuration.name, label: configuration.name }));

        fillSelect(comparisonBaseline, configurationOptions,
            defaultComparison ? defaultComparison.baseline.name : null);
        fillSelect(comparisonCompared, configurationOptions,
            defaultComparison ? defaultComparison.compared.name : null);
        fillSelect(comparisonPackage, packageOptions, ALL_PACKAGES);

        // The value each selector has until the URL or the user changes it
        const defaults = new Map(Object.values(selectors)
            .flatMap(tabSelectors => Object.values(tabSelectors))
            .map(select => [select, select.value]));

        // Apply the selection of the URL: show its tab, and give each selector
        // of that tab the value of the URL, or else its default value
        function readSelectionFromUrl() {
            const { tab, parameters } = selectionOfUrl();
            if (!selectTab(tab)) {
                return;
            }

            Object.entries(selectors[tab]).forEach(([name, select]) => {
                const value = parameters.get(name);
                const isOption = Array.from(select.options).some(option => option.value === value);

                if (value !== null && !isOption) {
                    console.warn(`Ignoring '${name}=${value}' in the URL: there is no such choice`);
                }
                select.value = isOption ? value : defaults.get(select);
            });
        }

        const evolutionView = new CodegenEvolutionView(data);
        const comparisonView = new CodegenComparisonView(data);

        function renderEvolution() {
            evolutionView.render(
                evolutionVariant.value, evolutionCategory.value, evolutionPackage.value);
        }

        function renderComparison() {
            comparisonView.render(
                comparisonBaseline.value, comparisonCompared.value, comparisonPackage.value);
        }

        readSelectionFromUrl();
        renderEvolution();
        renderComparison();

        const render = { evolution: renderEvolution, comparison: renderComparison };
        Object.entries(selectors).forEach(([tab, tabSelectors]) => {
            Object.values(tabSelectors).forEach(select => {
                select.disabled = false;
                select.addEventListener('change', () => {
                    render[tab]();
                    writeSelectionToUrl(tab);
                });
            });
        });

        // A URL pasted or edited while the page is displayed changes its
        // fragment only: the page is not loaded again
        window.addEventListener('hashchange', () => {
            readSelectionFromUrl();
            renderEvolution();
            renderComparison();
        });

    } catch (error) {
        console.error('Failed to load and display data:', error);

        // Show error message to user
        const statusElement = document.getElementById('status');
        if (statusElement) {
            statusElement.textContent = `Error: ${error.message}`;
            statusElement.className = 'status error';
        }
    }
});
