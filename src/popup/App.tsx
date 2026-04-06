import { useEffect, useState } from 'react';
import { Plus, Settings as SettingsIcon, ShieldCheck } from 'lucide-react';
import { SnippetList } from './components/SnippetList';
import { SnippetForm } from './components/SnippetForm';
import { SettingsView } from './components/SettingsView';
import { StorageService, Snippet } from '../utils/storage';

function App() {
    const [view, setView] = useState<'list' | 'form' | 'settings'>('list');
    const [snippets, setSnippets] = useState<Snippet[]>([]);
    const [editingSnippet, setEditingSnippet] = useState<Snippet | undefined>(undefined);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            if (typeof chrome !== 'undefined' && chrome.storage) {
                const data = await StorageService.get();
                setSnippets(data.vault.snippets);
            }
        } catch (error) {
            console.error('Failed to load storage:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSaveSnippet = async (data: Omit<Snippet, 'id' | 'usageCount'>) => {
        if (editingSnippet) {
            await StorageService.updateSnippet(editingSnippet.id, data);
        } else {
            await StorageService.addSnippet(data);
        }
        await loadData();
        setView('list');
        setEditingSnippet(undefined);
    };

    const handleDeleteSnippet = async (id: string) => {
        if (confirm('Are you sure you want to delete this snippet?')) {
            await StorageService.deleteSnippet(id);
            await loadData();
        }
    };

    const handleEdit = (snippet: Snippet) => {
        setEditingSnippet(snippet);
        setView('form');
    };

    const handleAddNew = () => {
        setEditingSnippet(undefined);
        setView('form');
    };

    const handleScanPage = async () => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab.id) {
            // Send message to content script to open vault
            try {
                await chrome.tabs.sendMessage(tab.id, { action: 'OPEN_VAULT' });
                window.close(); // Close popup so user can see page
            } catch (error) {
                console.error('Failed to send message:', error);
                alert('Could not connect to page. Make sure you are on Upwork or Fiverr.');
            }
        }
    };

    if (loading) {
        return <div className="flex items-center justify-center h-full">Loading...</div>;
    }

    return (
        <div className="flex flex-col h-[600px] w-[400px] bg-white">
            {view === 'settings' ? (
                <SettingsView onBack={() => setView('list')} />
            ) : view === 'form' ? (
                <SnippetForm
                    initialSnippet={editingSnippet}
                    onSave={handleSaveSnippet}
                    onCancel={() => {
                        setView('list');
                        setEditingSnippet(undefined);
                    }}
                />
            ) : (
                <>
                    {/* Header */}
                    <header className="flex items-center justify-between p-4 bg-white border-b sticky top-0 z-10">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
                                <ShieldCheck className="w-5 h-5" />
                            </div>
                            <h1 className="font-bold text-gray-900">Freelancer Vault</h1>
                        </div>
                        <div className="flex items-center gap-1">
                            <button
                                onClick={handleScanPage}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-full"
                                title="Scan Page"
                            >
                                <ShieldCheck className="w-5 h-5" />
                            </button>
                            <button
                                onClick={() => setView('settings')}
                                className="p-2 text-gray-500 hover:bg-gray-100 rounded-full"
                            >
                                <SettingsIcon className="w-5 h-5" />
                            </button>
                        </div>
                    </header>

                    {/* Main Content */}
                    <SnippetList
                        snippets={snippets}
                        onEdit={handleEdit}
                        onDelete={handleDeleteSnippet}
                    />

                    {/* Floating Add Action */}
                    <div className="p-4 border-t bg-gray-50 sticky bottom-0 space-y-2">
                        {/* Upgrade Banner for Free Tier */}
                        {snippets.length >= 2 && (
                            <div className="bg-amber-50 border border-amber-200 rounded-md p-2 text-xs text-amber-800 flex items-center justify-between">
                                <span>Free Tier Limit Reached ({snippets.length}/2)</span>
                                <button className="text-amber-900 font-bold hover:underline">Upgrade</button>
                            </div>
                        )}

                        <button
                            onClick={handleAddNew}
                            disabled={snippets.length >= 2}
                            className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 text-white rounded-lg font-medium shadow-md transition-colors ${snippets.length >= 2
                                ? 'bg-gray-400 cursor-not-allowed'
                                : 'bg-blue-600 hover:bg-blue-700'
                                }`}
                        >
                            <Plus className="w-5 h-5" />
                            Add to Vault
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}

export default App;
