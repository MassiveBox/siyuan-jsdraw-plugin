import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_CONFIRM_WINDOW_MS, guardDialogClose } from './dialog-close-guard';

const FIRST_ATTEMPT_AT = 1000;

function makeDialog() {
    const destroy = vi.fn();
    return { dialog: { destroy }, destroy };
}

describe('guardDialogClose', () => {
    it('rejects the first close attempt and shows a hint', () => {
        const { dialog, destroy } = makeDialog();
        const onHint = vi.fn();
        guardDialogClose(dialog, { now: () => FIRST_ATTEMPT_AT, onHint });

        dialog.destroy();

        expect(destroy).not.toHaveBeenCalled();
        expect(onHint).toHaveBeenCalledTimes(1);
    });

    it('allows a second attempt within the confirmation window', () => {
        let time = FIRST_ATTEMPT_AT;
        const { dialog, destroy } = makeDialog();
        guardDialogClose(dialog, { now: () => time, onHint: () => {} });

        dialog.destroy();
        time = FIRST_ATTEMPT_AT + DEFAULT_CONFIRM_WINDOW_MS - 500;
        dialog.destroy();

        expect(destroy).toHaveBeenCalledTimes(1);
    });

    it('forwards options from the confirming attempt', () => {
        let time = FIRST_ATTEMPT_AT;
        const { dialog, destroy } = makeDialog();
        guardDialogClose(dialog, { now: () => time, onHint: () => {} });

        dialog.destroy();
        time = 2000;
        const options = { reason: 'back' };
        dialog.destroy(options);

        expect(destroy).toHaveBeenCalledWith(options);
    });

    it('treats a late attempt as a new first attempt', () => {
        let time = FIRST_ATTEMPT_AT;
        const { dialog, destroy } = makeDialog();
        const onHint = vi.fn();
        guardDialogClose(dialog, { now: () => time, onHint });

        dialog.destroy();
        time = FIRST_ATTEMPT_AT + DEFAULT_CONFIRM_WINDOW_MS + 1;
        dialog.destroy();

        expect(destroy).not.toHaveBeenCalled();
        expect(onHint).toHaveBeenCalledTimes(2);
    });

    it('ignores duplicate native events arriving immediately', () => {
        let time = FIRST_ATTEMPT_AT;
        const { dialog, destroy } = makeDialog();
        const onHint = vi.fn();
        guardDialogClose(dialog, { now: () => time, onHint });

        dialog.destroy();
        time = 1050;
        dialog.destroy();

        expect(destroy).not.toHaveBeenCalled();
        expect(onHint).toHaveBeenCalledTimes(1);
    });

    it('closes immediately through the explicit close path', () => {
        const { dialog, destroy } = makeDialog();
        const onHint = vi.fn();
        const guard = guardDialogClose(dialog, { now: () => FIRST_ATTEMPT_AT, onHint });

        guard.close();

        expect(destroy).toHaveBeenCalledTimes(1);
        expect(onHint).not.toHaveBeenCalled();
    });
});
