import { Snippet } from '../../utils/storage';
import { Edit2, Copy, Trash2, Tag } from 'lucide-react';

interface SnippetListProps {
    snippets: Snippet[];
    onEdit: (snippet: Snippet) => void;
    onDelete: (id: string) => void;
}

export function SnippetList({ snippets, onEdit, onDelete }: SnippetListProps) {
    if (snippets.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center flex-1 p-8 text-center text-gray-500">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                    <Copy className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900">Your Vault is empty</h3>
                <p className="mt-1 text-sm">Add your best proposal snippets to get started.</p>
            </div>
        );
    }

    return (
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {snippets.map(snippet => (
                <div key={snippet.id} className="bg-white border rounded-lg p-3 hover:shadow-sm transition-shadow group">
                    <div className="flex items-start justify-between mb-2">
                        <h3 className="font-medium text-gray-900 truncate pr-2">{snippet.title}</h3>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                                onClick={() => onEdit(snippet)}
                                className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded"
                                title="Edit"
                            >
                                <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => onDelete(snippet.id)}
                                className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded"
                                title="Delete"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    <p className="text-sm text-gray-600 line-clamp-2 mb-3 bg-gray-50 p-2 rounded border border-gray-100 font-mono text-xs">
                        {snippet.content}
                    </p>

                    <div className="flex flex-wrap gap-1">
                        {snippet.tags.map(tag => (
                            <span key={tag} className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700">
                                <Tag className="w-3 h-3" />
                                {tag}
                            </span>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}
