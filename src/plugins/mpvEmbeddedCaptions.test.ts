import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import Events from 'utils/events';

import { addMpvEmbeddedCaptions } from './mpvEmbeddedCaptions';

const getUser = vi.hoisted(() => vi.fn());
vi.mock('lib/jellyfin-apiclient', () => ({
    ServerConnections: { getApiClient: () => ({ getUser, getCurrentUserId: () => 'user' }) }
}));

const OPTIONS = { item: { Id: 'channel', ServerId: 'server' }, mediaSource: { IsInfiniteStream: true } };
const flush = () => new Promise(resolve => {
    setTimeout(resolve);
});

const createPlayer = (IsInfiniteStream: boolean) => {
    const player = {
        _currentPlayOptions: null as { mediaSource: { IsInfiniteStream: boolean } } | null,
        play(options: typeof OPTIONS) {
            this._currentPlayOptions = { ...options, mediaSource: { IsInfiniteStream } };
            return Promise.resolve();
        },
        getEmbeddedCaptions: undefined as undefined | (() => { DisplayTitle: string, IsShowing: boolean }[]),
        setEmbeddedCaptions: undefined as undefined | ((index: number) => void)
    };
    addMpvEmbeddedCaptions(player);
    return player;
};

describe('mpvEmbeddedCaptions', () => {
    const userCommand = vi.fn();

    beforeEach(() => {
        getUser.mockResolvedValue({ Configuration: { SubtitleMode: 'Default' } });
        window.api = { player: { userCommand } };
    });

    afterEach(() => {
        delete window.api;
        userCommand.mockClear();
    });

    it('should toggle the captions of live streams', async () => {
        const player = createPlayer(true);
        expect(player.getEmbeddedCaptions?.()).toEqual([]);

        await player.play(OPTIONS);
        expect(player.getEmbeddedCaptions?.()).toEqual([{ DisplayTitle: 'CC', IsShowing: false }]);

        player.setEmbeddedCaptions?.(0);
        expect(userCommand).toHaveBeenLastCalledWith('set sid 1');
        expect(player.getEmbeddedCaptions?.()[0].IsShowing).toBe(true);

        player.setEmbeddedCaptions?.(-1);
        expect(userCommand).toHaveBeenLastCalledWith('set sid no');
        expect(player.getEmbeddedCaptions?.()[0].IsShowing).toBe(false);
    });

    it('should follow the subtitle preferences once playing, unless turned off', async () => {
        getUser.mockResolvedValue({ Configuration: { SubtitleMode: 'Always', SubtitleLanguagePreference: 'eng' } });
        const player = createPlayer(true);
        await player.play(OPTIONS);
        await flush();
        expect(userCommand).not.toHaveBeenCalledWith('set sid 1');

        Events.trigger(player, 'playing');
        expect(userCommand).toHaveBeenLastCalledWith('set sid 1');

        player.setEmbeddedCaptions?.(-1);
        Events.trigger(player, 'playing');
        expect(userCommand).toHaveBeenLastCalledWith('set sid no');
    });

    it('should start each stream without captions', async () => {
        const player = createPlayer(true);
        await player.play(OPTIONS);
        player.setEmbeddedCaptions?.(0);
        await player.play(OPTIONS);
        expect(player.getEmbeddedCaptions?.()[0].IsShowing).toBe(false);
    });

    it('should not offer captions for other media or without mpv commands', async () => {
        const recorded = createPlayer(false);
        await recorded.play(OPTIONS);
        expect(recorded.getEmbeddedCaptions?.()).toEqual([]);

        delete window.api;
        const live = createPlayer(true);
        await live.play(OPTIONS);
        expect(live.getEmbeddedCaptions?.()).toEqual([]);
    });
});
