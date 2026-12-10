// Measurements of the configurations, indexed for the views.
//
// A configuration is named REVISION-VARIANT: REVISION is a short name for a
// revision of the compiler, without '-', and VARIANT names the parameters the
// corpus is compiled with.
class CodegenData {
    constructor(rawData) {
        // name -> configuration, or null for a name that cannot be split
        this.configurations = new Map();

        rawData.forEach(row => {
            if (row.kind !== 'counter' || !row.configuration
                || CODEGEN_HIDDEN_COUNTERS.includes(row.name)) {
                return;
            }

            const configuration = this.configurationOfRow(row);
            if (!configuration) {
                return;
            }

            if (!configuration.packages.has(row.package)) {
                configuration.packages.set(row.package, new Map());
            }
            configuration.packages.get(row.package).set(row.name, row.value);
        });

        this.configurations.forEach((configuration, name) => {
            if (!configuration) {
                this.configurations.delete(name);
            }
        });

        const configurations = Array.from(this.configurations.values());
        const sortedSet = values => Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));

        this.revisions = CodegenData.orderedRevisions(configurations);
        this.variants = sortedSet(configurations.map(configuration => configuration.variant));
        this.packages = sortedSet(configurations.flatMap(
            configuration => Array.from(configuration.packages.keys())));
        this.counters = sortedSet(configurations.flatMap(
            configuration => Array.from(configuration.packages.values()).flatMap(
                counters => Array.from(counters.keys()))));
        this.categories = CodegenData.categoriesOf(this.counters);
    }

    configurationOfRow(row) {
        const name = row.configuration;

        if (!this.configurations.has(name)) {
            const separator = name.indexOf('-');
            if (separator <= 0 || separator === name.length - 1) {
                console.warn(`Ignoring configuration '${name}': it is not named REVISION-VARIANT`);
                this.configurations.set(name, null);
            } else {
                this.configurations.set(name, {
                    name: name,
                    revision: name.substring(0, separator),
                    variant: name.substring(separator + 1),
                    compilerRevision: row.compiler_revision,
                    compilerCommitHash: row.compiler_commit_hash,
                    parameters: row.parameters,
                    timestamp: row.timestamp,
                    packages: new Map() // package -> counter name -> value
                });
            }
        }

        return this.configurations.get(name);
    }

    // The revisions of the configurations, in the order they are displayed:
    // the releases, in the order of their tags, then the revisions identified
    // by a commit hash, in the order they were measured
    static orderedRevisions(configurations) {
        const revisions = new Map();

        configurations.forEach(configuration => {
            const revision = revisions.get(configuration.revision);
            if (!revision || configuration.timestamp < revision.timestamp) {
                const isCommit = /^[0-9a-f]{40}$/.test(configuration.compilerRevision);
                revisions.set(configuration.revision, {
                    name: configuration.revision,
                    compilerRevision: configuration.compilerRevision,
                    compilerCommitHash: configuration.compilerCommitHash,
                    isCommit: isCommit,
                    label: isCommit
                        ? configuration.compilerRevision.substring(0, 10)
                        : configuration.compilerRevision,
                    timestamp: configuration.timestamp
                });
            }
        });

        return Array.from(revisions.values()).sort((a, b) => {
            if (a.isCommit !== b.isCommit) {
                return a.isCommit ? 1 : -1;
            }
            if (a.isCommit) {
                return a.timestamp.localeCompare(b.timestamp);
            }
            return a.compilerRevision.localeCompare(b.compilerRevision, undefined, { numeric: true });
        });
    }

    static categoriesOf(counters) {
        const listed = new Set(CODEGEN_COUNTER_CATEGORIES.flatMap(category => category.counters));
        const others = counters.filter(counter => !listed.has(counter));

        if (others.length === 0) {
            return CODEGEN_COUNTER_CATEGORIES;
        }
        return [...CODEGEN_COUNTER_CATEGORIES, { ...OTHER_COUNTER_CATEGORY, counters: others }];
    }

    // The configuration of a revision and a variant, if it has been measured
    configuration(revisionName, variant) {
        return this.configurations.get(`${revisionName}-${variant}`) || null;
    }

    revisionOf(configuration) {
        return this.revisions.find(revision => revision.name === configuration.revision);
    }

    // The configurations, by revision and then by variant
    orderedConfigurations() {
        return this.revisions.flatMap(revision =>
            this.variants
                .map(variant => this.configuration(revision.name, variant))
                .filter(configuration => configuration !== null));
    }

    // Value of a counter for a package, or its sum over all the packages. It
    // is null when the configuration does not report the counter there.
    value(configuration, counter, pkg) {
        if (pkg !== ALL_PACKAGES) {
            const counters = configuration.packages.get(pkg);
            return counters && counters.has(counter) ? counters.get(counter) : null;
        }

        let total = null;
        configuration.packages.forEach(counters => {
            if (counters.has(counter)) {
                total = (total || 0) + counters.get(counter);
            }
        });
        return total;
    }
}
