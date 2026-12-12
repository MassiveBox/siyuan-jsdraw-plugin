// Fails the build when the version being built has no notes, or when a
// version has a note in one language but not the other.
import fs from 'node:fs';
import path from 'node:path';

const NOTES_DIR = path.join(process.cwd(), 'release-notes');
const NOTE_FILENAME = /^(v\d+\.\d+\.\d+)\.(en|zh-CN)\.md$/;
const REQUIRED_LOCALES = ['en', 'zh-CN'];

function findMissingNotes(dir, currentVersion) {
    const byVersion = new Map();
    if (fs.existsSync(dir)) {
        for (const file of fs.readdirSync(dir)) {
            const match = NOTE_FILENAME.exec(file);
            if (!match) continue;
            const [, version, locale] = match;
            if (!byVersion.has(version)) byVersion.set(version, new Set());
            byVersion.get(version).add(locale);
        }
    }

    const versions = new Set(byVersion.keys());
    versions.add(currentVersion);
    return [...versions].flatMap(version =>
        REQUIRED_LOCALES
            .filter(locale => !byVersion.get(version)?.has(locale))
            .map(locale => `${version}.${locale}.md`)
    );
}

try {
    const { version } = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf8'));
    if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) {
        console.error('[release-notes] package.json version must be a semantic version (x.y.z).');
        process.exit(1);
    }
    const missing = findMissingNotes(NOTES_DIR, `v${version}`);
    if (missing.length > 0) {
        console.error('[release-notes] Missing release notes:');
        for (const file of missing) console.error(`  - ${file}`);
        process.exit(1);
    }
    console.log(`[release-notes] EN/ZH note pairs are complete, including v${version}.`);
} catch (error) {
    console.error('[release-notes] Could not validate release notes:', error.message);
    process.exit(1);
}
