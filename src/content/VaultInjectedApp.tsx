import { useState, useEffect } from 'react';
import { ShieldCheck, X, Copy, Wand2, Loader2, CheckCircle2, Search, ExternalLink } from 'lucide-react';
import { StorageService, Snippet } from '../utils/storage';
import { JobParser } from '../utils/parser';
import { JobScanner, ScannedJob } from '../utils/JobScanner';

export function VaultInjectedApp() {
    const [isOpen, setIsOpen] = useState(false);
    const [snippets, setSnippets] = useState<Snippet[]>([]);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [jobDetails, setJobDetails] = useState<any>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedProposal, setGeneratedProposal] = useState<string | null>(null);

    // Scanner State
    const [isScanning, setIsScanning] = useState(false);
    const [scanResults, setScanResults] = useState<ScannedJob[]>([]);
    const [scanError, setScanError] = useState<string | null>(null);

    useEffect(() => {
        // Listen for manual trigger from Popup
        const listener = (message: any) => {
            if (message.action === 'OPEN_VAULT') {
                setIsOpen(true);
            }
        };
        chrome.runtime.onMessage.addListener(listener);
        return () => chrome.runtime.onMessage.removeListener(listener);
    }, []);

    useEffect(() => {
        if (isOpen) {
            loadSnippets();
            // Attempt to parse single job details
            const details = JobParser.parse();
            if (details.title) {
                setJobDetails(details);
            } else {
                setJobDetails(null); // Clear if not on a job page
            }
        }
    }, [isOpen]);

    const loadSnippets = async () => {
        const data = await StorageService.get();
        setSnippets(data.vault.snippets);
    };

    const handleToggleSelect = (id: string) => {
        setSelectedIds(prev =>
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
        );
    };

    const handleScan = async () => {
        setIsScanning(true);
        setScanError(null);
        setScanResults([]);
        try {
            const data = await StorageService.get();
            const { keywords, negativeKeywords } = data.settings.jobFilters || { keywords: [], negativeKeywords: [] };

            const results = await JobScanner.scan(keywords, negativeKeywords);
            setScanResults(results);

            if (results.length === 0) {
                setScanError("No matching jobs found on this page using your keywords.");
            }
        } catch (err: any) {
            console.error('Scan failed:', err);
            setScanError("Scan failed: " + err.message);
        } finally {
            setIsScanning(false);
        }
    };

    const handleGenerate = async () => {
        if (!jobDetails || selectedIds.length === 0) return;

        setIsGenerating(true);
        setGeneratedProposal(null);

        // Get raw text if description is missing or short, otherwise use description
        const jobText = jobDetails.description && jobDetails.description.length > 50
            ? jobDetails.description
            : JobParser.getRawTextForLLM();

        try {
            const response = await chrome.runtime.sendMessage({
                action: 'GENERATE_PROPOSAL',
                data: {
                    jobText: jobText,
                    snippetIds: selectedIds
                }
            });

            if (response.success) {
                setGeneratedProposal(response.data);
            } else {
                console.error('Generation failed:', response.error);
                setGeneratedProposal("Error generating proposal: " + response.error);
            }
        } catch (e: any) {
            setGeneratedProposal("Error: " + e.message);
        } finally {
            setIsGenerating(false);
        }
    };

    const handleCopy = (content: string) => {
        navigator.clipboard.writeText(content);
    };

    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                className="fixed bottom-4 right-4 z-[9999] p-3 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 transition-transform hover:scale-105 flex items-center gap-2"
                style={{ fontFamily: 'sans-serif' }}
            >
                <ShieldCheck className="w-6 h-6" />
                <span className="font-bold text-sm">Open Vault</span>
            </button>
        );
    }

    return (
        <div className="fixed top-0 right-0 h-full w-[400px] bg-white shadow-2xl z-[10000] border-l flex flex-col animate-in slide-in-from-right font-sans text-gray-800">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b bg-gray-50">
                <h2 className="font-bold text-lg flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-blue-600" />
                    Freelancer Vault
                </h2>
                <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-gray-200 rounded">
                    <X className="w-5 h-5 text-gray-500" />
                </button>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">

                {/* --- JOB SCANNER SECTION --- */}
                {!jobDetails && (
                    <div className="space-y-3">
                        <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-lg">
                            <h3 className="font-semibold text-indigo-900 mb-1 flex items-center gap-2">
                                <Search className="w-4 h-4" />
                                Job Scanner
                            </h3>
                            <p className="text-xs text-indigo-700 mb-3">
                                Scan this page for jobs matching your keywords.
                            </p>
                            <button
                                onClick={handleScan}
                                disabled={isScanning}
                                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2"
                            >
                                {isScanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                                {isScanning ? 'Scanning...' : 'Scan Page'}
                            </button>
                        </div>

                        {/* Scan Results */}
                        {scanError && (
                            <div className="text-sm text-red-600 bg-red-50 p-2 rounded border border-red-100">
                                {scanError}
                            </div>
                        )}

                        {scanResults.length > 0 && (
                            <div className="space-y-2">
                                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                                    Found {scanResults.length} Matches
                                </h4>
                                {scanResults.map((job) => (
                                    <div key={job.id} className="p-3 border rounded-lg hover:bg-gray-50 group transition-colors">
                                        <div className="flex justify-between items-start mb-1">
                                            <h5 className="font-medium text-blue-900 line-clamp-1" title={job.title}>{job.title}</h5>
                                            <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full font-mono">
                                                {job.matchScore}%
                                            </span>
                                        </div>
                                        <p className="text-xs text-gray-500 line-clamp-2 mb-2">
                                            {job.description}
                                        </p>
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-mono text-gray-700 font-medium">
                                                {job.budget || 'N/A'}
                                            </span>
                                            <a
                                                href={job.link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-blue-600 hover:text-blue-800 flex items-center gap-1 font-medium bg-blue-50 px-2 py-1 rounded hover:bg-blue-100 transition-colors"
                                            >
                                                View Job <ExternalLink className="w-3 h-3" />
                                            </a>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* --- SINGLE JOB CONTEXT --- */}
                {jobDetails && (
                    <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg text-sm relative group">
                        <h3 className="font-semibold text-blue-900 mb-1">Detected Job</h3>
                        <p className="text-blue-800 line-clamp-2" title={jobDetails.title || ''}>
                            {jobDetails.title || 'Unknown Title'}
                        </p>
                        <p className="text-blue-600 text-xs mt-1 font-mono">
                            {jobDetails.budget ? `Budget: ${jobDetails.budget}` : 'Budget not found'}
                        </p>

                        <button
                            onClick={() => setJobDetails(null)}
                            className="absolute top-2 right-2 text-xs text-blue-400 hover:text-blue-700 bg-white/50 hover:bg-white px-2 py-0.5 rounded transition-all opacity-0 group-hover:opacity-100"
                            title="Wrongly detected? Switch to Scanner."
                        >
                            Scan Page Instead
                        </button>
                    </div>
                )}

                {/* Generated Result */}
                {generatedProposal && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3 animate-in fade-in">
                        <div className="flex items-center justify-between mb-2">
                            <h3 className="text-sm font-bold text-green-900 flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4" />
                                Generated Proposal
                            </h3>
                            <button
                                onClick={() => handleCopy(generatedProposal)}
                                className="text-green-700 hover:text-green-900 text-xs font-medium flex items-center gap-1"
                            >
                                <Copy className="w-3 h-3" /> Copy
                            </button>
                        </div>
                        <div className="text-xs text-gray-700 whitespace-pre-wrap max-h-60 overflow-y-auto p-2 bg-white rounded border border-green-100">
                            {generatedProposal}
                        </div>
                    </div>
                )}

                {/* Snippets Selection (Only show if job detected) */}
                {jobDetails && (
                    <div>
                        <h3 className="text-sm font-bold text-gray-700 mb-2">Select Snippets to Include</h3>
                        <div className="space-y-2">
                            {snippets.map(snippet => (
                                <div
                                    key={snippet.id}
                                    className={`border rounded-lg p-3 transition-colors cursor-pointer ${selectedIds.includes(snippet.id)
                                        ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500'
                                        : 'border-gray-200 hover:border-gray-300'
                                        }`}
                                    onClick={() => handleToggleSelect(snippet.id)}
                                >
                                    <div className="flex items-center gap-2 mb-1">
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.includes(snippet.id)}
                                            readOnly
                                            className="w-4 h-4 text-blue-600 rounded"
                                        />
                                        <span className="font-medium text-sm text-gray-900">{snippet.title}</span>
                                    </div>
                                    <p className="text-xs text-gray-500 line-clamp-2 pl-6">
                                        {snippet.content}
                                    </p>
                                </div>
                            ))}

                            {snippets.length === 0 && (
                                <div className="text-center text-gray-500 py-4 border-2 border-dashed rounded-lg">
                                    <p>No snippets found.</p>
                                    <p className="text-xs mt-1">Add them in the extension popup.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Footer Actions (Only show if job detected) */}
            {jobDetails && (
                <div className="p-4 border-t bg-gray-50">
                    <button
                        onClick={handleGenerate}
                        disabled={selectedIds.length === 0 || isGenerating}
                        className={`w-full flex items-center justify-center gap-2 px-4 py-3 text-white rounded-lg font-bold shadow-sm transition-all ${selectedIds.length === 0 || isGenerating
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 transform hover:-translate-y-0.5'
                            }`}
                    >
                        {isGenerating ? (
                            <>
                                <Loader2 className="w-5 h-5 animate-spin" />
                                Generating...
                            </>
                        ) : (
                            <>
                                <Wand2 className="w-5 h-5" />
                                Generate Proposal ({selectedIds.length})
                            </>
                        )}
                    </button>
                </div>
            )}
        </div>
    );
}
