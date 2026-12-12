import type { Plugin } from 'siyuan';

import { PLUGIN_VERSION } from '@/const';
import type { PluginConfig } from '@/config';
import {
    collectNotes,
    getAvailableVersions,
    getNotesForVersion,
} from '@/release-notes-data';
import { simpleDialog } from '@/libs/dialog';

export class ReleaseNotesManager {

    private readonly notes = collectNotes();

    constructor(private plugin: Plugin, private config: PluginConfig) {}

    async showUpgradeNotes(): Promise<void> {
        if (!this.config.isUpgraded()) return;

        try {
            const locale = this.plugin.i18n.releaseNotesLocale as string;
            const markdown = getNotesForVersion(this.notes, PLUGIN_VERSION, locale);
            if (markdown) {
                this.showDialog(locale, () => void this.markAcknowledged());
            } else {
                await this.markAcknowledged();
            }
        } catch (error) {
            console.warn('[jsdraw] Could not display release notes:', error);
        }
    }

    /** Open the release notes manually */
    showReleaseNotes(): void {
        try {
            const locale = this.plugin.i18n.releaseNotesLocale as string;
            this.showDialog(locale);
        } catch (error) {
            console.warn('[jsdraw] Could not display release notes:', error);
        }
    }

    private async markAcknowledged(): Promise<void> {
        try {
            await this.config.acknowledgeUpgrade();
        } catch (error) {
            console.warn('[jsdraw] Could not save release note state:', error);
        }
    }

    private showDialog(locale: string, onClose?: () => void): void {
        const strings = (this.plugin.i18n as Record<string, any>).releaseNotes as Record<string, string>;

        const root = document.createElement('div');
        root.style.cssText = 'display:flex; flex-direction:column; width:100%; height:100%;';

        const versions = getAvailableVersions(this.notes);
        const selectedVersion = versions.includes(PLUGIN_VERSION) ? PLUGIN_VERSION : versions[0] ?? '';

        const header = document.createElement('div');
        header.style.cssText = 'display:flex; align-items:center; gap:8px; flex-wrap:wrap; padding:8px 16px 0;';
        const label = document.createElement('span');
        label.textContent = strings.version;
        const select = document.createElement('select');
        select.className = 'b3-select';
        for (const version of versions) {
            const option = document.createElement('option');
            option.value = version;
            option.textContent = `v${version}${version === PLUGIN_VERSION ? ` ${strings.current}` : ''}`;
            select.appendChild(option);
        }
        select.value = selectedVersion;
        header.append(label, select);
        root.appendChild(header);

        const body = document.createElement('div');
        body.className = 'b3-dialog__content b3-typography item__readme';
        body.style.cssText = 'flex:1; overflow-y:auto;';
        const renderVersion = (version: string): void => {
            const markdown = getNotesForVersion(this.notes, version, locale);
            if (markdown) {
                body.innerHTML = window.Lute.New().Md2HTML(markdown);
            } else {
                body.textContent = strings.noNotes;
            }
            body.scrollTop = 0;
        };
        renderVersion(selectedVersion);
        select.addEventListener('change', () => renderVersion(select.value));
        root.appendChild(body);

        const actions = document.createElement('div');
        actions.className = 'b3-dialog__action';
        if (onClose) {
            actions.innerHTML = `
                <button class="b3-button b3-button--cancel">${strings.remindLater}</button>
                <div class="fn__space"></div>
                <button class="b3-button b3-button--text">${strings.close}</button>`;
        } else {
            actions.innerHTML = `<button class="b3-button b3-button--text">${strings.close}</button>`;
        }
        root.appendChild(actions);

        let acknowledgeOnDestroy = true;
        const { dialog } = simpleDialog({
            title: strings.title,
            ele: root,
            width: '720px',
            height: '70vh',
            callback: () => {
                if (onClose && acknowledgeOnDestroy) onClose();
            },
        });
        const buttons = actions.querySelectorAll('button');
        if (onClose) {
            const [remindLater, close] = buttons;
            remindLater?.addEventListener('click', () => {
                acknowledgeOnDestroy = false;
                dialog.destroy();
            });
            close?.addEventListener('click', () => dialog.destroy());
        } else {
            buttons[0]?.addEventListener('click', () => dialog.destroy());
        }
    }
}
