/**
 * Closed captions embedded in the video stream (CEA-608), which the server does not report as subtitle streams.
 * The browser or hls.js exposes them as text tracks once it finds them.
 */

type MediaWithTracks = Pick<HTMLMediaElement, 'textTracks'>;

/** Gets the embedded caption tracks of a media element, excluding the tracks created to render subtitle streams. */
export function getEmbeddedCaptionTracks(media?: MediaWithTracks | null): TextTrack[] {
    return Array.from(media?.textTracks ?? [])
        .filter(track => track.kind === 'captions' && !track.label.includes('manualTrack'));
}

/** Shows the embedded caption track at the given index and hides the others. Use -1 to hide all of them. */
export function showEmbeddedCaptionTrack(media: MediaWithTracks | null | undefined, index: number) {
    getEmbeddedCaptionTracks(media).forEach((track, i) => {
        // Hidden instead of disabled, so that cues are still collected and captions show immediately when enabled
        track.mode = i === index ? 'showing' : 'hidden';
    });
}
