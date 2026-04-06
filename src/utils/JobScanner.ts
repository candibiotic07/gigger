export interface ScannedJob {
    id: string;
    title: string;
    description: string;
    budget: string | null;
    link: string;
    postedTime: string | null;
    clientPaymentVerified: boolean;
    matchScore: number; // 0-100 based on keywords
}

export class JobScanner {
    static async scan(keywords: string[], negativeKeywords: string[]): Promise<ScannedJob[]> {
        console.log('Scanning for jobs/services with keywords:', keywords, 'User negative keywords:', negativeKeywords);

        // 1. Identify Job/Service Cards
        // Expanded selectors to include Project Catalog (Services) and generic containers
        const selectors = [
            'section.up-card-section',
            'div.job-tile',
            'article[data-test="job-tile"]',
            '.up-card-list-section .up-card-section',
            '[data-test="service-tile"]', // Project Catalog
            '.up-project-tile',
            'article' // Generic fallback for any list item
        ];

        let jobCards: NodeListOf<Element> | null = null;
        for (const selector of selectors) {
            const found = document.querySelectorAll(selector);
            if (found.length > 0) {
                console.log(`Found ${found.length} items using selector: ${selector}`);
                jobCards = found;
                break;
            }
        }

        if (!jobCards || jobCards.length === 0) {
            console.warn('[JobScanner] No standard job cards found. Dumping DEEP debug info...');
            console.log(`[JobScanner] Current URL: ${window.location.href}`);
            console.log(`[JobScanner] Total elements in document: ${document.querySelectorAll('*').length}`);

            // Log body start to see if we are in a weird state
            const bodyHtml = document.body.innerHTML;
            console.log(`[JobScanner] Body HTML (first 500 chars): ${bodyHtml.substring(0, 500)}`);

            // Dump all unique class names on DIVs to find the right ones
            const divs = document.querySelectorAll('div');
            const classList = new Set<string>();
            divs.forEach(div => {
                if (div.className && typeof div.className === 'string') {
                    div.className.split(' ').forEach(c => c.trim() && classList.add(c));
                }
            });
            console.log(`[JobScanner] Unique CSS classes found on (${divs.length}) DIVs:`, Array.from(classList).sort().slice(0, 100)); // Limit to 100 to avoid console spam

            // Strict selector debug
            console.log(`[JobScanner] Strict selector match counts:`);
            selectors.forEach(sel => {
                const count = document.querySelectorAll(sel).length;
                console.log(`  - "${sel}": ${count}`);
            });

            // Look for Project Catalog specific structure
            const serviceTiles = document.querySelectorAll('[data-test="service-tile"], .up-project-tile');
            console.log(`[JobScanner] Found ${serviceTiles.length} specific Service attributes.`);

            // Check for data-test attributes generic
            const dataTests = document.querySelectorAll('[data-test]');
            const dataTestValues = new Set();
            dataTests.forEach(el => dataTestValues.add(el.getAttribute('data-test')));
            console.log(`[JobScanner] Found data-test attributes:`, Array.from(dataTestValues).slice(0, 50));

            return [];
        }

        const results: ScannedJob[] = [];

        jobCards.forEach((card, index) => {
            try {
                // Extract Data
                const titleEl = card.querySelector('h3, h4, a.job-title-link, .up-line-clamp-v2, strong');
                const title = titleEl?.textContent?.trim();

                if (!title) return; // Skip if no title found

                const linkEl = card.querySelector('a[href*="/jobs/"], a[href*="/services/product/"], a.job-title-link, a');
                let link = linkEl?.getAttribute('href') || '';
                if (link && !link.startsWith('http')) {
                    link = window.location.origin + link;
                }

                const descriptionEl = card.querySelector('[data-test="job-description-text"], .job-description-text, span.text-body-sm, .service-description');
                const description = descriptionEl?.textContent?.trim() || '';

                const budgetEl = card.querySelector('[data-test="budget"], .job-type, strong.text-body-sm, .service-price');
                const textContent = card.textContent || '';

                // Generic Price/Budget Regex (Standard: $500, Hourly: $20-$40, Services: From $100)
                let budget = budgetEl?.textContent?.trim() || null;
                if (!budget) {
                    const match = textContent.match(/(?:\$|From\s\$|Fixed-price\s-\s\$)([\d,]+(?:\.\d+)?)/i);
                    if (match) budget = match[0];
                }

                const postedTimeEl = card.querySelector('[data-test="posted-on"], .posted-on');
                const postedTime = postedTimeEl?.textContent?.trim() || null;

                const paymentVerified = !!card.querySelector('.payment-verified, .payment-verified-icon');

                // Filter Logic
                const fullText = `${title} ${description}`.toLowerCase();
                const safeKeywords = keywords.map(k => k.toLowerCase()).filter(k => k);
                const safeNegatives = negativeKeywords.map(k => k.toLowerCase()).filter(k => k);

                // 1. Negative Keyword Check
                const hasNegative = safeNegatives.some(neg => fullText.includes(neg));
                if (hasNegative) return; // Skip this job

                // 2. Positive Keyword Check
                // If no keywords provided, include all (unless negative matched)
                let matchScore = 0;
                if (safeKeywords.length > 0) {
                    const matchedCount = safeKeywords.reduce((acc, k) => acc + (fullText.includes(k) ? 1 : 0), 0);
                    if (matchedCount === 0) return; // Skip if no keywords match
                    matchScore = Math.round((matchedCount / safeKeywords.length) * 100);
                } else {
                    matchScore = 100; // No filters = 100% match
                }

                results.push({
                    id: `job-${index}-${Date.now()}`,
                    title,
                    description,
                    budget,
                    link,
                    postedTime,
                    clientPaymentVerified: paymentVerified,
                    matchScore
                });

            } catch (err) {
                console.error('Error parsing job card:', err);
            }
        });

        // 5. DEBUGGING: If no jobs found, dump some DOM info to help identify selectors
        if (results.length === 0) {
            console.warn('[JobScanner] No jobs found. Dumping debug info...');

            // Log strict candidates
            console.log(`[JobScanner] Strict selector match counts:`);
            selectors.forEach(sel => {
                const count = document.querySelectorAll(sel).length;
                console.log(`  - "${sel}": ${count}`);
            });

            // Log generic candidates (articles/sections)
            const articles = document.querySelectorAll('article');
            console.log(`[JobScanner] Found ${articles.length} <article> elements.`);
            if (articles.length > 0) {
                console.log('Sample <article> classes:', Array.from(articles).slice(0, 3).map(el => el.className));
                console.log('Sample <article> relative HTML:', Array.from(articles).slice(0, 1).map(el => el.outerHTML.slice(0, 300) + '...'));
            }

            const sections = document.querySelectorAll('section');
            console.log(`[JobScanner] Found ${sections.length} <section> elements.`);
            if (sections.length > 0) {
                console.log('Sample <section> classes:', Array.from(sections).slice(0, 3).map(el => el.className));
            }

            // Look for Project Catalog specific structure
            const serviceTiles = document.querySelectorAll('[data-test="service-tile"], .up-project-tile');
            console.log(`[JobScanner] Found ${serviceTiles.length} specific Service attributes.`);
        }

        console.log(`Scan complete. Found ${results.length} matching jobs.`);
        return results;
    }
}
