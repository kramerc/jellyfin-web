import type { UserDto } from '@jellyfin/sdk/lib/generated-client/models/user-dto';
import { SubtitlePlaybackMode } from '@jellyfin/sdk/lib/generated-client/models/subtitle-playback-mode';

import { ServerConnections } from 'lib/jellyfin-apiclient';

export interface PlayOptions {
    item?: { Id?: string, ServerId?: string } | null;
    mediaSource?: { IsInfiniteStream?: boolean } | null;
}

interface CaptionTrack {
    label: string;
    language: string;
}

/** Normalizes a language code, so that e.g. "eng" and "en-US" are both "en". */
function normalizeLanguage(language: string) {
    try {
        return new Intl.Locale(language.trim()).language;
    } catch {
        return language.trim().toLowerCase();
    }
}

/** Gets the languages to show captions in automatically, or null when they should stay off. An empty list means any language. */
export function getAutomaticCaptionLanguages(configuration: UserDto['Configuration']): string[] | null {
    if (!configuration || configuration.SubtitleMode !== SubtitlePlaybackMode.Always) return null;
    return (configuration.SubtitleLanguagePreference || '')
        .split(',')
        .filter(language => language.trim())
        .map(normalizeLanguage);
}

/**
 * Decides which embedded caption track to show.
 *
 * The server applies the subtitle preferences of the user to the subtitle streams it knows, which do not include the captions
 * embedded in live TV. A choice the user makes wins for as long as the same channel is played and the preferences stay the same.
 */
export class EmbeddedCaptionPreference {
    private itemId?: string;
    private languages: string[] | null = null;
    private isLoaded = false;
    /** The preferences the choice was made with */
    private loadedPreferences?: string;
    /** The label of the chosen track, null when turned off or undefined when nothing was chosen */
    private choice?: string | null;

    /** Loads the preferences for a stream that starts playing. */
    async load({ item, mediaSource }: PlayOptions) {
        const itemId = item?.Id;
        if (itemId !== this.itemId) {
            this.choice = undefined;
        }
        this.itemId = itemId;
        this.languages = null;
        this.isLoaded = false;

        if (!mediaSource?.IsInfiniteStream || !item?.ServerId) return;

        try {
            const apiClient = ServerConnections.getApiClient(item.ServerId);
            // getCurrentUser() caches the user, so it would miss changes to the preferences
            const user = await apiClient?.getUser(apiClient.getCurrentUserId());
            if (this.itemId !== itemId) return;

            this.languages = getAutomaticCaptionLanguages(user?.Configuration);
            const preferences = `${user?.Configuration?.SubtitleMode}|${user?.Configuration?.SubtitleLanguagePreference}`;
            if (preferences !== this.loadedPreferences) {
                this.choice = undefined;
            }
            this.loadedPreferences = preferences;
        } catch (err) {
            console.warn('[EmbeddedCaptionPreference] failed to get the subtitle preferences', err);
        }
        if (this.itemId === itemId) {
            this.isLoaded = true;
        }
    }

    /** Remembers the track chosen by the user, or null when the captions were turned off. */
    choose(track: CaptionTrack | null) {
        this.choice = track ? track.label : null;
    }

    /** Gets the index of the track to show, or -1 when there is none. */
    findTrack(tracks: CaptionTrack[]) {
        if (!this.isLoaded) return -1;

        if (this.choice !== undefined) {
            return tracks.findIndex(track => track.label === this.choice);
        }

        const languages = this.languages;
        if (!languages) return -1;
        // The language of additional channels is often unknown, so those are never picked automatically
        return tracks.findIndex(({ language }) => (
            language && (!languages.length || languages.includes(normalizeLanguage(language)))
        ));
    }
}
