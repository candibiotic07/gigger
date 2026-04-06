import { JobDetails, ParserStrategy } from './parsers/ParserStrategy';
import { UpworkParser } from './parsers/UpworkParser';
import { FiverrParser } from './parsers/FiverrParser';

export type { JobDetails }; // Re-export for compatibility

export class JobParser {
    private static strategies: ParserStrategy[] = [
        new UpworkParser(),
        new FiverrParser()
    ];

    static parse(): JobDetails {
        const url = window.location.href;
        const hostname = window.location.hostname;

        // 0. IGNORE SEARCH/LIST PAGES
        // We do NOT want to parse "Results for X" as a single job.
        // Common Upwork list patterns: /nx/search/jobs, /jobs/search, /saved-jobs
        if (url.includes('/search') || url.includes('/saved-jobs') || url.includes('/ab/jobs/')) {
            return {
                title: null,
                description: null,
                budget: null,
                clientName: null,
                source: 'failed'
            };
        }

        // 1. Try Specific Strategy
        for (const strategy of this.strategies) {
            if (strategy.canParse(hostname)) {
                const result = strategy.parse();
                if (result) return result;
            }
        }

        // 2. Fallback to Heuristics (Generic)
        return this.parseWithHeuristics();
    }

    private static parseWithHeuristics(): JobDetails {
        let details: JobDetails = {
            title: null,
            description: null,
            budget: null,
            clientName: null,
            source: 'failed'
        };

        // 1. Title Heuristic
        const h1 = document.querySelector('h1');
        if (h1) details.title = h1.innerText.trim();

        // 2. Budget Heuristic (Simplified regex scan)
        const budgetRegex = /(\$\d+(?:,\d+)*(?:\.\d+)?)/;
        const allText = document.body.innerText.substring(0, 3000); // Optimization
        const budgetMatch = allText.match(budgetRegex);
        if (budgetMatch) details.budget = budgetMatch[0];

        // 3. Description Heuristic (Meta tag often works generically)
        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc) details.description = metaDesc.getAttribute('content');

        if (details.title && details.description) {
            details.source = 'heuristic';
        }

        return details;
    }

    static getRawTextForLLM(): string {
        return document.body.innerText.substring(0, 5000);
    }
}
