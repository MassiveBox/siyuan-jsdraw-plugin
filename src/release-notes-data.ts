const BUNDLED_NOTES = import.meta.glob('../release-notes/v*.md', {
    query: '?raw',
    import: 'default',
    eager: true,
}) as Record<string, string>;

const NOTE_FILENAME = /v?(\d+\.\d+\.\d+)\.([^.]+)\.md$/;

export const DEFAULT_LOCALE = 'en';

/** Group bundled Markdown files by version, then by locale. */
export function collectNotes(
    files: Record<string, string> = BUNDLED_NOTES,
): Map<string, Map<string, string>> {
    const notes = new Map<string, Map<string, string>>();
    for (const [path, markdown] of Object.entries(files)) {
        const match = NOTE_FILENAME.exec(path);
        if (!match) continue;
        const [, version, locale] = match;
        if (!notes.has(version)) notes.set(version, new Map());
        notes.get(version)!.set(locale, markdown);
    }
    return notes;
}

/** Get one version's note in the requested locale, falling back to English. */
export function getNotesForVersion(
    notes: Map<string, Map<string, string>>,
    version: string,
    locale: string,
): string | undefined {
    const translations = notes.get(version);
    return translations?.get(locale) ?? translations?.get(DEFAULT_LOCALE);
}
