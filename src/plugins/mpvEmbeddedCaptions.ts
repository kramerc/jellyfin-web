/**
 * Adds closed captions (CEA-608) to the mpv player that Jellyfin Media Player / Jellyfin Desktop provides.
 *
 * The desktop app plays live TV directly, and mpv decodes the captions in the video stream itself. The server does not
 * report them as a subtitle stream though, so they have to be offered and selected separately.
 */

import Events from 'utils/events';

import { EmbeddedCaptionPreference, type PlayOptions } from './embeddedCaptionPreference';

export const MPV_VIDEO_PLAYER_ID = 'mpvvideoplayer';

/** mpv only decodes the first caption channel (CC1), which carries the primary language. The server declares it as English too. */
const CC1 = { label: 'CC', language: 'en' };

interface MpvVideoPlayer {
    _currentPlayOptions?: PlayOptions | null;
    play(options: PlayOptions): Promise<unknown>;
    getEmbeddedCaptions?(): { DisplayTitle: string, IsShowing: boolean }[];
    setEmbeddedCaptions?(index: number): void;
}

declare global {
    interface Window {
        api?: { player?: { userCommand?(command: string): void } };
    }
}

const runMpvCommand = (command: string) => window.api?.player?.userCommand?.(command);

/** Lets the player offer the closed captions of live streams, in the same way as the HTML video player. */
export function addMpvEmbeddedCaptions(player: MpvVideoPlayer) {
    const play = player.play;
    const preference = new EmbeddedCaptionPreference();
    let isShowing = false;
    let isPlaying = false;

    const canShow = () => !!player._currentPlayOptions?.mediaSource?.IsInfiniteStream && !!window.api?.player?.userCommand;

    const show = (value: boolean) => {
        isShowing = value;
        // The server leaves subtitle streams out of live TV, so the captions are the first subtitle track
        runMpvCommand(`set sid ${value ? '1' : 'no'}`);
    };

    const applyPreference = () => {
        // The app resets the subtitle track while loading, so this has to wait until it is playing
        if (isPlaying && !isShowing && canShow() && preference.findTrack([ CC1 ]) === 0) {
            show(true);
        }
    };

    player.play = function (options) {
        // The app starts every stream without subtitles
        isShowing = false;
        isPlaying = false;
        // Otherwise mpv only adds the caption track when it finds the first caption
        runMpvCommand('set sub-create-cc-track yes');
        void preference.load(options).then(applyPreference);
        return play.call(this, options);
    };

    Events.on(player, 'playing', () => {
        isPlaying = true;
        applyPreference();
    });

    player.getEmbeddedCaptions = () => (canShow() ? [{ DisplayTitle: CC1.label, IsShowing: isShowing }] : []);

    player.setEmbeddedCaptions = index => {
        preference.choose(index === -1 ? null : CC1);
        show(index !== -1);
    };
}
