const BUNDLED_NOTES = import.meta.glob('../release-notes/v*.md', {
    query: '?raw',
    import: 'default',
    eager: true,
}) as Record<string, string>;

const NOTE_FILENAME = /v?(\d+\.\d+\.\d+)\.([^.]+)\.md$/;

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

/** Version keys sorted from newest to oldest (numeric semver order). */
export function getAvailableVersions(
    notes: Map<string, Map<string, string>>,
): string[] {
    return [...notes.keys()].sort((a, b) => compareVersions(b, a));
}

function compareVersions(a: string, b: string): number {
    const left = a.split('.').map(Number);
    const right = b.split('.').map(Number);
    for (let i = 0; i < 3; i++) {
        const diff = (left[i] ?? 0) - (right[i] ?? 0);
        if (diff !== 0) return diff;
    }
    return 0;
}

/** Get one version's note in the requested locale. */
export function getNotesForVersion(
    notes: Map<string, Map<string, string>>,
    version: string,
    locale: string,
): string | undefined {
    return notes.get(version)?.get(locale);
}
