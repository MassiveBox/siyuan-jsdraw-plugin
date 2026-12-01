// Fails the build when a release note exists in one language but not the other.
import fs from 'node:fs';
import path from 'node:path';

const NOTES_DIR = path.join(process.cwd(), 'release-notes');
const NOTE_FILENAME = /^(v\d+\.\d+\.\d+)\.(en|zh-CN)\.md$/;
const REQUIRED_LOCALES = ['en', 'zh-CN'];

function findMissingTranslations(dir) {
    const byVersion = new Map();
    for (const file of fs.readdirSync(dir)) {
        const match = NOTE_FILENAME.exec(file);
        if (!match) continue;
        const [, version, locale] = match;
        if (!byVersion.has(version)) byVersion.set(version, new Set());
        byVersion.get(version).add(locale);
    }
    return [...byVersion.entries()].flatMap(([version, locales]) =>
        REQUIRED_LOCALES
            .filter(locale => !locales.has(locale))
            .map(locale => `${version}.${locale}.md`)
    );
}

if (!fs.existsSync(NOTES_DIR)) {
    console.log('[release-notes] No release-notes/ directory; skipping check.');
} else {
    let missing;
    try {
        missing = findMissingTranslations(NOTES_DIR);
    } catch (error) {
        console.error('[release-notes] Could not read release notes:', error.message);
        process.exit(1);
    }
    if (missing.length > 0) {
        console.error('[release-notes] Missing translation files:');
        for (const file of missing) console.error(`  - ${file}`);
        process.exit(1);
    }
    console.log('[release-notes] EN/ZH note pairs are complete.');
}
