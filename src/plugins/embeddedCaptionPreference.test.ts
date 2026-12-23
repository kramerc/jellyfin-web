import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EmbeddedCaptionPreference } from './embeddedCaptionPreference';

const getUser = vi.hoisted(() => vi.fn());
vi.mock('lib/jellyfin-apiclient', () => ({
    ServerConnections: { getApiClient: () => ({ getUser, getCurrentUserId: () => 'user' }) }
}));

const CC3 = { label: 'CC3', language: '' };
const SPANISH = { label: 'Spanish', language: 'es' };
const ENGLISH = { label: 'English CC', language: 'en' };
const TRACKS = [ CC3, SPANISH, ENGLISH ];

const channel = (Id: string, IsInfiniteStream = true) => ({ item: { Id, ServerId: 'server' }, mediaSource: { IsInfiniteStream } });
const setUser = (SubtitleMode: string, SubtitleLanguagePreference: string | null) => {
    getUser.mockResolvedValue({ Configuration: { SubtitleMode, SubtitleLanguagePreference } });
};

describe('EmbeddedCaptionPreference', () => {
    let preference: EmbeddedCaptionPreference;

    beforeEach(() => {
        preference = new EmbeddedCaptionPreference();
        setUser('Always', 'eng');
    });

    it('should pick the preferred language once its track appears', async () => {
        expect(preference.findTrack(TRACKS)).toBe(-1);
        await preference.load(channel('a'));
        expect(preference.findTrack([ CC3, SPANISH ])).toBe(-1);
        expect(preference.findTrack(TRACKS)).toBe(2);
    });

    it.each([
        ['Always', 'spa', 1],
        ['Always', 'fre', -1],
        ['Always', 'fre,eng', 2],
        ['Always', '', 1],
        ['Always', null, 1],
        ['Default', 'eng', -1],
        ['Smart', 'eng', -1],
        ['OnlyForced', 'eng', -1],
        ['None', 'eng', -1]
    ])('should respect mode %s with language %s', async (mode, language, expected) => {
        setUser(mode, language);
        await preference.load(channel('a'));
        expect(preference.findTrack(TRACKS)).toBe(expected);
    });

    it('should keep a manual choice until another channel is played', async () => {
        await preference.load(channel('a'));
        preference.choose(null);
        expect(preference.findTrack(TRACKS)).toBe(-1);

        // The stream restarts e.g. when changing the quality
        await preference.load(channel('a'));
        expect(preference.findTrack(TRACKS)).toBe(-1);
        preference.choose(CC3);
        expect(preference.findTrack(TRACKS)).toBe(0);

        await preference.load(channel('b'));
        expect(preference.findTrack(TRACKS)).toBe(2);
    });

    it('should follow changed preferences, even after a manual choice', async () => {
        await preference.load(channel('a'));
        preference.choose(ENGLISH);
        setUser('None', 'eng');
        await preference.load(channel('a'));
        expect(preference.findTrack(TRACKS)).toBe(-1);

        setUser('Always', 'eng');
        await preference.load(channel('a'));
        expect(preference.findTrack(TRACKS)).toBe(2);
    });

    it('should not pick captions for other media or when the preferences are unavailable', async () => {
        await preference.load(channel('a', false));
        expect(preference.findTrack(TRACKS)).toBe(-1);

        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        getUser.mockRejectedValue(new Error('offline'));
        await preference.load(channel('b'));
        expect(preference.findTrack(TRACKS)).toBe(-1);
    });
});
