import { useState } from 'react';
import { Snippet } from '../../utils/storage';
import { Save, X } from 'lucide-react';

interface SnippetFormProps {
    initialSnippet?: Snippet;
    onSave: (snippet: Omit<Snippet, 'id' | 'usageCount'>) => void;
    onCancel: () => void;
}

export function SnippetForm({ initialSnippet, onSave, onCancel }: SnippetFormProps) {
    const [title, setTitle] = useState(initialSnippet?.title || '');
    const [content, setContent] = useState(initialSnippet?.content || '');
    const [tags, setTags] = useState(initialSnippet?.tags ? initialSnippet.tags.join(', ') : '');
    const [type, setType] = useState<Snippet['type']>(initialSnippet?.type || 'other');
    const [folder, setFolder] = useState(initialSnippet?.folder || '');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({
            title,
            content,
            type,
            folder: folder.trim() || undefined,
            tags: tags.split(',').map(t => t.trim()).filter(Boolean)
        });
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-col h-full bg-white">
            <div className="flex items-center justify-between p-4 border-b">
                <h2 className="text-lg font-semibold">{initialSnippet ? 'Edit Snippet' : 'New Snippet'}</h2>
                <button type="button" onClick={onCancel} className="p-2 hover:bg-gray-100 rounded-full">
                    <X className="w-5 h-5 text-gray-500" />
                </button>
            </div>

            <div className="flex-1 p-4 space-y-4 overflow-y-auto">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                    <input
                        type="text"
                        required
                        value={title}
                        onChange={e => setTitle(e.target.value)}
                        className="w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="e.g. React Case Study"
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                        <select
                            value={type}
                            onChange={e => setType(e.target.value as Snippet['type'])}
                            className="w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                        >
                            <option value="intro">Intro</option>
                            <option value="bio">Bio</option>
                            <option value="case_study">Case Study</option>
                            <option value="testimonial">Testimonial</option>
                            <option value="question">Question</option>
                            <option value="other">Other</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Folder</label>
                        <input
                            type="text"
                            value={folder}
                            onChange={e => setFolder(e.target.value)}
                            className="w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            placeholder="e.g. SaaS"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tags (comma separated)</label>
                    <input
                        type="text"
                        value={tags}
                        onChange={e => setTags(e.target.value)}
                        className="w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Tech, SaaS, Intro..."
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
                    <textarea
                        required
                        value={content}
                        onChange={e => setContent(e.target.value)}
                        className="w-full h-48 p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
                        placeholder="Paste your proven proposal snippet here..."
                    />
                </div>
            </div>

            <div className="p-4 border-t bg-gray-50 flex justify-end gap-2">
                <button type="button" onClick={onCancel} className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-200 rounded-md">
                    Cancel
                </button>
                <button type="submit" className="flex items-center gap-2 px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-md">
                    <Save className="w-4 h-4" />
                    Save Snippet
                </button>
            </div>
        </form>
    );
}
