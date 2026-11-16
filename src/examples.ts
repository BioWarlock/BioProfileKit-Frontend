/**
 * Example datasets offered in the submit form ("Try with an example").
 *
 * Each file lives in public/examples/ and is served as a static asset. When a
 * user loads an example, the file is fetched, handed to the normal upload
 * flow, and the preset below is applied to the form. The user can then change
 * any option before submitting, and compare the resulting reports.
 *
 * To add an example: put the file into public/examples/ and add an entry here.
 * Keep example files small (a few thousand rows) so demo jobs finish quickly.
 */

export interface ExamplePreset {
    tax: boolean
    func: 'go' | 'cog' | null
    uniprot: 'swissprot' | 'trembl' | null
    targetColumn: string
    kmer: number
    topN: number
}

export interface ExampleDataset {
    /** Stable id, used in ?example=<id> links and analytics */
    id: string
    /** Path below public/, served from the site root */
    file: string
    title: string
    description: string
    source: { name: string; url: string }
    preset: ExamplePreset
    /** Short "try this" suggestions shown after loading */
    tryThis: string[]
}

export const EXAMPLES: ExampleDataset[] = [
    {
        id: 'iedb',
        file: '/examples/iedb_test.tsv',
        title: 'Immune epitopes (IEDB subset)',
        description:
            'MHC binding assays for viral peptides: peptide sequences, source organism and host, ' +
            'measured binding affinities and a binding class.',
        source: { name: 'Immune Epitope Database (IEDB)', url: 'https://www.iedb.org' },
        preset: {
            tax: true,
            func: null,
            uniprot: null,
            targetColumn: 'bind_class',
            kmer: 3,
            topN: 20,
        },
        tryThis: [
            'Clear the target column — the target-specific plots in Multivariate Statistics disappear.',
            'Turn off Taxonomy Analysis — the organism columns are then profiled as plain categories.',
            'Change the k-mer size — the k-mer statistics of the peptide sequences change.',
        ],
    },
]

export function findExample(id: unknown): ExampleDataset | undefined {
    return typeof id === 'string' ? EXAMPLES.find(e => e.id === id) : undefined
}
