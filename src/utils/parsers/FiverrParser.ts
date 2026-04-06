import { ParserStrategy, JobDetails } from './ParserStrategy';

export class FiverrParser implements ParserStrategy {
    canParse(url: string): boolean {
        return url.includes('fiverr.com');
    }

    parse(): JobDetails | null {
        const selectors = {
            title: ['.gig-title', 'h1'],
            description: ['.description', '.gig-description'],
            budget: '.price-label'
        };

        const details = this.extractDetails(selectors);
        if (!details.title) return null;

        details.source = 'selector';
        return details;
    }

    private extractDetails(selectors: any): JobDetails {
        const getText = (selector: string | string[]) => {
            const sels = Array.isArray(selector) ? selector : [selector];
            for (const s of sels) {
                const el = document.querySelector(s);
                if (el && el.textContent) return el.textContent.trim();
            }
            return null;
        };

        return {
            title: getText(selectors.title),
            description: getText(selectors.description),
            budget: getText(selectors.budget),
            clientName: null,
            source: 'selector'
        };
    }
}
