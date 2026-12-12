/**
 * Guards a SiYuan dialog against accidental closes (Android Back, Esc, or any
 * other programmatic `destroy()` call).
 */
export interface CloseableDialog {
    destroy(options?: any): void;
}

export interface DialogCloseGuardOptions {
    /** Time in milliseconds in which a second attempt closes the dialog. */
    confirmWindowMs?: number;
    /** Ignore attempts too close to the previous one (duplicate native events). */
    duplicateEventMs?: number;
    /** Injectable clock, mainly for tests. */
    now?: () => number;
    /** Called on a rejected first attempt so the user learns how to close. */
    onHint?: (confirmWindowMs: number) => void;
}

export interface DialogCloseGuard {
    /** Close immediately, bypassing the two-step confirmation. */
    close(): void;
}

export const DEFAULT_CONFIRM_WINDOW_MS = 3000;
const DEFAULT_DUPLICATE_EVENT_MS = 100;

export function guardDialogClose(
    dialog: CloseableDialog,
    options: DialogCloseGuardOptions = {},
): DialogCloseGuard {
    const confirmWindowMs = options.confirmWindowMs ?? DEFAULT_CONFIRM_WINDOW_MS;
    const duplicateEventMs = options.duplicateEventMs ?? DEFAULT_DUPLICATE_EVENT_MS;
    const now = options.now ?? Date.now;
    const onHint = options.onHint ?? (() => {});
    const originalDestroy = dialog.destroy.bind(dialog);

    let firstAttemptAt: number | null = null;

    dialog.destroy = (dialogOptions?: any) => {
        const timestamp = now();
        if (firstAttemptAt !== null) {
            if (timestamp - firstAttemptAt < duplicateEventMs) {
                return;
            }
            if (timestamp - firstAttemptAt <= confirmWindowMs) {
                originalDestroy(dialogOptions);
                return;
            }
        }
        firstAttemptAt = timestamp;
        onHint(confirmWindowMs);
    };

    return {
        close() {
            firstAttemptAt = null;
            originalDestroy();
        },
    };
}
