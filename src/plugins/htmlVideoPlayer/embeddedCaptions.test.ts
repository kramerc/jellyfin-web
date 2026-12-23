import { describe, expect, it } from 'vitest';

import { getEmbeddedCaptionTracks, showEmbeddedCaptionTrack } from './embeddedCaptions';

const createMedia = () => {
    const textTracks = [
        { kind: 'subtitles', label: 'manualTrack', mode: 'showing' },
        { kind: 'captions', label: 'English CC', mode: 'hidden' },
        { kind: 'captions', label: 'Spanish', mode: 'hidden' },
        { kind: 'metadata', label: 'id3', mode: 'hidden' }
    ];
    return { textTracks } as unknown as HTMLMediaElement;
};
const modes = (media: HTMLMediaElement) => Array.from(media.textTracks).map(t => t.mode);

describe('embeddedCaptions', () => {
    it('should only return embedded caption tracks', () => {
        expect(getEmbeddedCaptionTracks(createMedia()).map(t => t.label)).toEqual(['English CC', 'Spanish']);
        expect(getEmbeddedCaptionTracks(null)).toEqual([]);
    });

    it('should show one track and leave other kinds alone', () => {
        const media = createMedia();
        showEmbeddedCaptionTrack(media, 1);
        expect(modes(media)).toEqual(['showing', 'hidden', 'showing', 'hidden']);
        showEmbeddedCaptionTrack(media, 0);
        expect(modes(media)).toEqual(['showing', 'showing', 'hidden', 'hidden']);
        showEmbeddedCaptionTrack(media, -1);
        expect(modes(media)).toEqual(['showing', 'hidden', 'hidden', 'hidden']);
    });
});
