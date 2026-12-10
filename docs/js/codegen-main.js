// Replace the options of a selector, each one given as { value, label }
function fillSelect(select, options, selectedValue) {
    select.innerHTML = '';
    options.forEach(({ value, label }) => {
        const selected = value === selectedValue;
        select.add(new Option(label, value, selected, selected));
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    const dataLoader = new DataLoader('configurations');
    const evolutionVariant = document.getElementById('evolution-variant');
    const evolutionCategory = document.getElementById('evolution-category');
    const evolutionPackage = document.getElementById('evolution-package');
    const comparisonBaseline = document.getElementById('comparison-baseline');
    const comparisonCompared = document.getElementById('comparison-compared');
    const comparisonPackage = document.getElementById('comparison-package');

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

        // Compare by default the last two revisions measured with the first variant
        const configurations = data.orderedConfigurations();
        const candidates = configurations.filter(
            configuration => configuration.variant === data.variants[0]);
        const configurationOptions = configurations.map(
            configuration => ({ value: configuration.name, label: configuration.name }));

        fillSelect(comparisonBaseline, configurationOptions,
            candidates[Math.max(0, candidates.length - 2)].name);
        fillSelect(comparisonCompared, configurationOptions,
            candidates[candidates.length - 1].name);
        fillSelect(comparisonPackage, packageOptions, ALL_PACKAGES);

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

        renderEvolution();
        renderComparison();

        [evolutionVariant, evolutionCategory, evolutionPackage].forEach(select => {
            select.disabled = false;
            select.addEventListener('change', renderEvolution);
        });
        [comparisonBaseline, comparisonCompared, comparisonPackage].forEach(select => {
            select.disabled = false;
            select.addEventListener('change', renderComparison);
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
