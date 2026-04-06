import { ParserStrategy, JobDetails } from './ParserStrategy';

export class UpworkParser implements ParserStrategy {
    canParse(url: string): boolean {
        return url.includes('upwork.com');
    }

    parse(): JobDetails | null {
        const selectors = {
            title: ['.job-title', 'h1', '[data-test="job-title"]'],
            description: ['.job-description', '[data-test="job-description"]', '.break-word'],
            budget: '[data-test="budget"]',
            client: '[data-test="client-country"]'
        };

        const details = this.extractDetails(selectors);
        if (!details.title && !details.description) return null;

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
            clientName: getText(selectors.client),
            source: 'selector'
        };
    }
}
