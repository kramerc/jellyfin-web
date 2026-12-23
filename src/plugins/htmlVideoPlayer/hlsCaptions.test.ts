import { describe, expect, it } from 'vitest';

import { layoutCues } from './hlsCaptions';

const cue = (line: number, text: string, position = 20) => ({ id: text, line, text, position, snapToLines: true }) as unknown as VTTCue;

describe('layoutCues', () => {
    it('should join adjacent rows and place them on the caption grid', () => {
        const [ result, ...rest ] = layoutCues([ cue(15, 'c', 10), cue(14, 'b'), cue(13, 'a') ]);
        expect(rest).toEqual([]);
        expect(result).toMatchObject({ text: 'a\nb\nc', snapToLines: false, line: 74, position: 10 });
    });

    it('should keep separated rows apart', () => {
        const result = layoutCues([ cue(1, 'top'), cue(15, 'bottom') ]);
        expect(result.map(c => c.text)).toEqual([ 'top', 'bottom' ]);
        expect(result[0].line).toBe(10);
        expect(Number(result[1].line)).toBeCloseTo(84.67, 1);
    });
});
