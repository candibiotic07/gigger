
export interface JobDetails {
    title: string | null;
    description: string | null;
    budget: string | null;
    clientName: string | null;
    source: 'selector' | 'heuristic' | 'llm' | 'failed';
}

export interface ParserStrategy {
    canParse(url: string): boolean;
    parse(): JobDetails | null;
}
