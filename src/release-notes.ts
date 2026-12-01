import type { Plugin } from 'siyuan';

import { PLUGIN_VERSION } from '@/const';
import type { PluginConfig } from '@/config';
import { collectNotes, DEFAULT_LOCALE, getNotesForVersion } from '@/release-notes-data';
import { simpleDialog } from '@/libs/dialog';

export class ReleaseNotesManager {

    private readonly notes = collectNotes();

    constructor(private plugin: Plugin, private config: PluginConfig) {}

    async showUpgradeNotes(): Promise<void> {
        if (!this.config.isUpgraded()) return;

        try {
            const locale = (this.plugin.i18n.releaseNotesLocale as string) || DEFAULT_LOCALE;
            const markdown = getNotesForVersion(this.notes, PLUGIN_VERSION, locale);
            if (markdown) {
                this.showDialog(markdown, () => void this.markAcknowledged());
            } else {
                await this.markAcknowledged();
            }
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

    private showDialog(markdown: string, onClose: () => void): void {
        const strings: Record<string, string> =
            (this.plugin.i18n as Record<string, any>).releaseNotes ?? {};

        const root = document.createElement('div');
        root.style.cssText = 'display:flex; flex-direction:column; width:100%; height:100%;';

        const body = document.createElement('div');
        body.className = 'b3-dialog__content b3-typography item__readme';
        body.style.cssText = 'flex:1; overflow-y:auto;';
        body.innerHTML = window.Lute.New().Md2HTML(markdown);
        root.appendChild(body);

        const actions = document.createElement('div');
        actions.className = 'b3-dialog__action';
        actions.innerHTML = `
            <button class="b3-button b3-button--cancel">${strings.remindLater ?? 'Remind me later'}</button>
            <div class="fn__space"></div>
            <button class="b3-button b3-button--text">${strings.close ?? 'Close'}</button>`;
        root.appendChild(actions);

        let acknowledgeOnDestroy = true;
        const { dialog } = simpleDialog({
            title: strings.title,
            ele: root,
            width: '720px',
            height: '70vh',
            callback: () => {
                if (acknowledgeOnDestroy) onClose();
            },
        });
        const [remindLater, close] = actions.querySelectorAll('button');
        remindLater?.addEventListener('click', () => {
            acknowledgeOnDestroy = false;
            dialog.destroy();
        });
        close?.addEventListener('click', () => dialog.destroy());
    }
}
