import type Hls from 'hls.js';
import type { HlsConfig } from 'hls.js';

/** The CEA-608 grid has 15 rows, placed inside the safe area covering the middle 80% of the video. */
const GRID_ROWS = 15;
const SAFE_AREA_TOP = 10;
const SAFE_AREA_HEIGHT = 80;

/* The parts of the hls.js internals used below, which are not exported */
interface CaptionParser {
    channels: ({ outputFilter?: { dispatchCue?: () => void } } | null)[];
    cueSplitAtTime(time: number): void;
}
interface UserdataSamples {
    samples: { pts: number, bytes?: Uint8Array }[];
}
interface TimelineControllerInternals {
    cea608Parser1?: CaptionParser;
    cea608Parser2?: CaptionParser;
    onFragParsingUserdata(event: string, data: UserdataSamples): void;
}
type CueHandler = HlsConfig['cueHandler'];

/**
 * Joins the cues of adjacent rows and positions them on the CEA-608 grid.
 *
 * By default hls.js uses the row as a text line number, so the captions end up too high when the text is smaller than a row.
 */
export function layoutCues(cues: VTTCue[]): VTTCue[] {
    const rows = [...cues].sort((a, b) => Number(a.line) - Number(b.line));
    const blocks: { row: number, lastRow: number, cue: VTTCue }[] = [];

    for (const cue of rows) {
        const row = Number(cue.line);
        const block = blocks[blocks.length - 1];
        if (block && row === block.lastRow + 1) {
            block.lastRow = row;
            block.cue.text += `\n${cue.text}`;
            block.cue.id += `-${cue.id}`;
            block.cue.position = Math.min(Number(block.cue.position), Number(cue.position));
        } else {
            blocks.push({ row, lastRow: row, cue });
        }
    }

    return blocks.map(({ row, cue }) => {
        cue.snapToLines = false;
        cue.line = SAFE_AREA_TOP + (row - 1) * SAFE_AREA_HEIGHT / GRID_ROWS;
        return cue;
    });
}

/** Creates the hls.js options that make embedded captions show on time and in the right place. */
export function getHlsCaptionConfig(HlsPlayer: typeof Hls): Partial<HlsConfig> {
    const { cueHandler, timelineController } = HlsPlayer.DefaultConfig;
    if (!cueHandler || !timelineController) return {};

    const positionedCueHandler: CueHandler = {
        newCue(track, startTime, endTime, captionScreen) {
            const cues = layoutCues(cueHandler.newCue(null, startTime, endTime, captionScreen))
                .filter(cue => !track?.cues?.getCueById(cue.id));
            if (track) {
                // Cues cannot be added to a disabled track
                if (track.mode === 'disabled') track.mode = 'hidden';
                cues.forEach(cue => {
                    track.addCue(cue);
                });
            }
            return cues;
        }
    };

    const BaseController = timelineController as unknown as new (hls: Hls) => TimelineControllerInternals;

    /**
     * By default hls.js only adds a caption once the next one replaces it. A caption that stays longer than the buffered
     * duration would be added too late to be seen, so add what is on screen at the end of each parsed chunk.
     */
    class PromptTimelineController extends BaseController {
        onFragParsingUserdata(event: string, data: UserdataSamples) {
            super.onFragParsingUserdata(event, data);

            const end = data.samples.reduce((max, sample) => (sample.bytes ? Math.max(max, sample.pts) : max), -Infinity);
            if (!Number.isFinite(end)) return;

            for (const parser of [ this.cea608Parser1, this.cea608Parser2 ]) {
                parser?.cueSplitAtTime(end);
                parser?.channels.forEach(channel => {
                    channel?.outputFilter?.dispatchCue?.();
                });
            }
        }
    }

    return {
        cueHandler: positionedCueHandler,
        timelineController: PromptTimelineController as unknown as HlsConfig['timelineController'],
        // hls.js calls these "Unknown CC" when the playlist does not declare them
        captionsTextTrack3Label: 'CC3',
        captionsTextTrack4Label: 'CC4'
    };
}
