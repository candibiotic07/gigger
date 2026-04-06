import { useState, useEffect, FormEvent } from 'react';
import { StorageService, Settings } from '../../utils/storage';
import { Save, ArrowLeft, Key, Lock } from 'lucide-react';

interface SettingsViewProps {
    onBack: () => void;
}

export function SettingsView({ onBack }: SettingsViewProps) {
    const [settings, setSettings] = useState<Settings>({
        openAIKey: '',
        useBYOK: false,
        theme: 'light',
        jobFilters: {
            keywords: [],
            negativeKeywords: []
        }
    });
    const [persona, setPersona] = useState({ name: '', role: '', experience: '' });
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        const data = await StorageService.get();
        // Merge with defaults to ensure all fields exist
        setSettings({
            openAIKey: data.settings.openAIKey || '',
            useBYOK: data.settings.useBYOK || false,
            theme: data.settings.theme || 'light',
            jobFilters: {
                keywords: data.settings.jobFilters?.keywords || [],
                negativeKeywords: data.settings.jobFilters?.negativeKeywords || []
            }
        });
        setPersona(data.vault.persona || { name: '', role: '', experience: '' });
    };

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        const data = await StorageService.get();
        await StorageService.save({
            settings: { ...data.settings, ...settings },
            vault: { ...data.vault, persona }
        });
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    };

    const handleKeywordChange = (type: 'keywords' | 'negativeKeywords', value: string) => {
        const keywords = value.split(',').map(k => k.trim()).filter(Boolean);
        setSettings(prev => ({
            ...prev,
            jobFilters: {
                ...(prev.jobFilters || { keywords: [], negativeKeywords: [] }),
                [type]: keywords
            }
        }));
    };

    return (
        <form onSubmit={handleSave} className="flex flex-col h-full bg-white">
            <div className="flex items-center justify-between p-4 border-b">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                    <button type="button" onClick={onBack} className="p-1 hover:bg-gray-100 rounded mr-1">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    Settings
                </h2>
                <div className="flex items-center gap-2">
                    {saved && <span className="text-green-600 text-sm font-medium">Saved!</span>}
                    <button
                        type="submit"
                        className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
                    >
                        Save
                    </button>
                </div>
            </div>

            <div className="flex-1 p-4 space-y-6 overflow-y-auto">
                {/* Persona Section */}
                <div className="space-y-4">
                    <h3 className="font-medium text-gray-900 border-b pb-2">Your Persona</h3>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                            <input
                                type="text"
                                value={persona?.name || ''}
                                onChange={e => setPersona({ ...persona, name: e.target.value })}
                                className="w-full p-2 border rounded-md"
                                placeholder="Your Name"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                            <input
                                type="text"
                                value={persona?.role || ''}
                                onChange={e => setPersona({ ...persona, role: e.target.value })}
                                className="w-full p-2 border rounded-md"
                                placeholder="e.g. Full Stack Dev"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Experience Summary</label>
                        <textarea
                            value={persona?.experience || ''}
                            onChange={e => setPersona({ ...persona, experience: e.target.value })}
                            className="w-full p-2 border rounded-md h-20 text-sm"
                            placeholder="Briefly describe your expertise..."
                        />
                    </div>
                </div>

                {/* Job Filters Section */}
                <div className="space-y-4">
                    <h3 className="font-medium text-gray-900 border-b pb-2">Job Filters</h3>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Keywords (comma separated)</label>
                        <input
                            type="text"
                            value={settings.jobFilters?.keywords?.join(', ') || ''}
                            onChange={e => handleKeywordChange('keywords', e.target.value)}
                            className="w-full p-2 border rounded-md"
                            placeholder="React, Node.js, SaaS"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Negative Keywords</label>
                        <input
                            type="text"
                            value={settings.jobFilters?.negativeKeywords?.join(', ') || ''}
                            onChange={e => handleKeywordChange('negativeKeywords', e.target.value)}
                            className="w-full p-2 border rounded-md"
                            placeholder="Wordpress, Entry level"
                        />
                    </div>
                </div>

                {/* Tier Info */}
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                    <div className="flex items-start gap-3">
                        <div className="p-2 bg-blue-100 rounded-lg">
                            <Lock className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                            <h3 className="font-medium text-blue-900">Privacy Mode</h3>
                            <p className="text-sm text-blue-700 mt-1">
                                Enable "Bring Your Own Key" (BYOK) to communicate directly with OpenAI from your browser.
                            </p>
                        </div>
                    </div>
                </div>

                {/* BYOK Toggle */}
                <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-gray-700">Enable BYOK Mode</label>
                    <input
                        type="checkbox"
                        checked={settings.useBYOK}
                        onChange={e => setSettings({ ...settings, useBYOK: e.target.checked })}
                        className="w-10 h-6 rounded-full bg-gray-200 checked:bg-blue-600 transition-colors cursor-pointer"
                    />
                </div>

                {/* API Key Input */}
                <div className={`transition-opacity ${settings.useBYOK ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">OpenAI API Key</label>
                    <div className="relative">
                        <Key className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                        <input
                            type="password"
                            value={settings.openAIKey || ''}
                            onChange={e => setSettings({ ...settings, openAIKey: e.target.value })}
                            className="w-full pl-9 p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            placeholder="sk-..."
                            disabled={!settings.useBYOK}
                        />
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                        Keys are stored locally in Chrome Storage. They never touch our servers.
                    </p>
                </div>
            </div>

            <div className="p-4 border-t bg-gray-50 flex justify-end">
                <button
                    type="submit"
                    className={`flex items-center gap-2 px-4 py-2 text-sm text-white rounded-md transition-all ${saved ? 'bg-green-600' : 'bg-blue-600 hover:bg-blue-700'
                        }`}
                >
                    {saved ? 'Saved!' : 'Save Settings'}
                    {!saved && <Save className="w-4 h-4" />}
                </button>
            </div>
        </form>
    );
}
