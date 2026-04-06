
export interface Snippet {
    id: string;
    title: string;
    content: string;
    tags: string[];
    folder?: string;
    type: 'intro' | 'bio' | 'case_study' | 'testimonial' | 'question' | 'other';
    usageCount: number;
}

export interface Persona {
    name: string;
    role: string;
    experience: string;
}

export interface Settings {
    openAIKey: string | null;
    useBYOK: boolean;
    theme: 'light' | 'dark';
    jobFilters: {
        keywords: string[];
        negativeKeywords: string[];
    };
}

export interface LogEntry {
    jobKey: string;
    timestamp: string;
    status: 'success' | 'failed';
}

export interface LocalState {
    userTier: 'free' | 'pro';
    vault: {
        snippets: Snippet[];
        persona: Persona;
    };
    settings: Settings;
    logs: LogEntry[];
}

export const TIERS = {
    free: {
        maxSnippets: 2,
        maxScans: 10,
        canUseBYOK: false
    },
    pro: {
        maxSnippets: Infinity,
        maxScans: Infinity,
        canUseBYOK: true
    }
};

const DEFAULT_STATE: LocalState = {
    userTier: 'free',
    vault: {
        snippets: [],
        persona: {
            name: '',
            role: '',
            experience: ''
        }
    },
    settings: {
        openAIKey: null,
        useBYOK: false,
        theme: 'light',
        jobFilters: {
            keywords: [],
            negativeKeywords: []
        }
    },
    logs: []
};

export class StorageService {
    static async get(): Promise<LocalState> {
        const result = await chrome.storage.local.get(null);
        if (Object.keys(result).length === 0) {
            return DEFAULT_STATE;
        }

        // Merge with defaults to handle schema updates/migrations
        return {
            ...DEFAULT_STATE,
            ...result,
            vault: {
                ...DEFAULT_STATE.vault,
                ...(result.vault || {}),
                persona: {
                    ...DEFAULT_STATE.vault.persona,
                    ...(result.vault?.persona || {})
                }
            },
            settings: {
                ...DEFAULT_STATE.settings,
                ...(result.settings || {}),
                jobFilters: {
                    ...DEFAULT_STATE.settings.jobFilters,
                    ...(result.settings?.jobFilters || {})
                }
            }
        } as LocalState;
    }

    static async save(data: Partial<LocalState>): Promise<void> {
        await chrome.storage.local.set(data);
    }

    static async canAddSnippet(): Promise<boolean> {
        const state = await this.get(); // Correctly await the state
        const limit = TIERS[state.userTier]?.maxSnippets ?? 2;
        return state.vault.snippets.length < limit;
    }

    static async addSnippet(snippet: Omit<Snippet, 'id' | 'usageCount'>): Promise<Snippet> {
        if (!(await this.canAddSnippet())) {
            throw new Error('Snippet limit reached for this tier.');
        }

        const state = await this.get();
        const newSnippet: Snippet = {
            ...snippet,
            id: crypto.randomUUID(),
            usageCount: 0
        };

        const updatedsnippets = [...state.vault.snippets, newSnippet];
        await this.save({
            vault: {
                ...state.vault,
                snippets: updatedsnippets
            }
        });

        return newSnippet;
    }

    static async updateSnippet(id: string, updates: Partial<Snippet>): Promise<void> {
        const state = await this.get();
        const updatedsnippets = state.vault.snippets.map(s =>
            s.id === id ? { ...s, ...updates } : s
        );

        await this.save({
            vault: {
                ...state.vault,
                snippets: updatedsnippets
            }
        });
    }

    static async deleteSnippet(id: string): Promise<void> {
        const state = await this.get();
        const updatedsnippets = state.vault.snippets.filter(s => s.id !== id);

        await this.save({
            vault: {
                ...state.vault,
                snippets: updatedsnippets
            }
        });
    }
}
