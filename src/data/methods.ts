// Typed access to the method catalogue shown on the Methods page.
//
// To add or change a method, edit methods.json only — the page renders
// whatever is listed there. A missing required field (category id/title,
// method measure/description) fails the type check at build time.

import rawCatalogue from './methods.json'

export interface MethodReference {
    /** Short citation shown as link text, e.g. "Shannon 1948" */
    label: string
    /** Full title, shown as tooltip */
    title?: string
    /** DOI or other URL; the label is shown as plain text when absent */
    url?: string
}

export interface Method {
    /** Name of the measure */
    measure: string
    /** Optional explicit anchor id; derived from the measure name when absent */
    id?: string
    /** dataset | univariate | bivariate | multivariate (shown with a friendly label) */
    level?: string
    /** What the measure tells the user */
    description: string
    /** Formula or rule */
    definition?: string
    /** Where and how it appears in the report */
    presentation?: string
    /** e.g. "planned" for methods that are not implemented yet */
    status?: string
    references?: MethodReference[]
}

export interface MethodCategory {
    /** Anchor id, e.g. "numeric" → /methods#numeric */
    id: string
    title: string
    /** Sidebar group; consecutive categories with the same group are listed together */
    group?: string
    /** Short text shown below the category heading */
    intro?: string
    /** Note that the category depends on a job option, linked to the Guide */
    requires?: { label: string; to: string }
    methods: Method[]
}

export interface MethodCatalogue {
    categories: MethodCategory[]
}

/** A method with its resolved anchor id */
export interface ResolvedMethod extends Method {
    anchor: string
}

export interface ResolvedCategory extends Omit<MethodCategory, 'methods'> {
    methods: ResolvedMethod[]
}

const catalogue: MethodCatalogue = rawCatalogue

/** "Cramér's V, bias-corrected" → "cramer-s-v-bias-corrected" */
export function slugify(text: string): string {
    return text
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
}

export interface CategoryGroup {
    title: string
    categories: ResolvedCategory[]
}

/** Groups consecutive categories by their `group` field, keeping the JSON order */
export function groupCategories(categories: ResolvedCategory[]): CategoryGroup[] {
    const groups: CategoryGroup[] = []
    for (const category of categories) {
        const title = category.group ?? ''
        const last = groups[groups.length - 1]
        if (last && last.title === title) last.categories.push(category)
        else groups.push({ title, categories: [category] })
    }
    return groups
}

export const methodCategories: ResolvedCategory[] = catalogue.categories.map(category => ({
    ...category,
    methods: category.methods.map(method => ({
        ...method,
        anchor: method.id ?? `${category.id}-${slugify(method.measure)}`,
    })),
}))

if (import.meta.env.DEV) {
    const seen = new Set<string>()
    for (const anchor of [
        ...methodCategories.map(c => c.id),
        ...methodCategories.flatMap(c => c.methods.map(m => m.anchor)),
    ]) {
        if (seen.has(anchor)) console.warn(`[methods.json] duplicate anchor id "${anchor}" — set an explicit "id"`)
        seen.add(anchor)
    }
}
