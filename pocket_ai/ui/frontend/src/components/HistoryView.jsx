import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Clock, User, Bot } from 'lucide-react';

const API_BASE = import.meta.env.VITE_POCKET_API_BASE || 'http://localhost:8000';
const API_KEY = import.meta.env.VITE_POCKET_API_KEY;

function HistoryView() {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchHistory();
    }, []);

    const fetchHistory = async () => {
        try {
            const headers = API_KEY ? { 'X-Pocket-Key': API_KEY } : {};
            const res = await axios.get(`${API_BASE}/history`, { headers });
            // Reverse to show newest first
            setHistory([...res.data].reverse());
        } catch (err) {
            console.error("Failed to fetch history", err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <div className="text-slate-400 animate-pulse">Loading history...</div>;
    }

    if (history.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-slate-500">
                <Clock size={48} className="mb-4 opacity-50" />
                <p>No conversation history yet.</p>
            </div>
        );
    }

    const filteredHistory = history.filter(turn =>
        turn.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
        turn.agent.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                    <Clock className="text-blue-400" />
                    Conversation History
                </h2>
                <div className="relative">
                    <input
                        type="text"
                        placeholder="Search conversations..."
                        className="bg-slate-900 border border-slate-700 text-white rounded-lg pl-4 pr-10 py-2 outline-none focus:border-blue-500 w-full md:w-64"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            {filteredHistory.length === 0 ? (
                <div className="text-center py-10 text-slate-500">
                    No conversations match your search.
                </div>
            ) : (
                filteredHistory.map((turn, idx) => (
                    <div key={idx} className="bg-slate-900 rounded-lg p-6 border border-slate-800 space-y-4">
                        <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                            <span>{new Date(turn.timestamp * 1000).toLocaleString()}</span>
                            {turn.intent && <span className="font-mono bg-slate-800 px-2 py-1 rounded">Intent: {turn.intent.type}</span>}
                        </div>

                        <div className="flex gap-4">
                            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                                <User size={16} className="text-white" />
                            </div>
                            <div className="flex-1">
                                <p className="text-slate-300">{turn.user}</p>
                            </div>
                        </div>

                        <div className="flex gap-4 border-t border-slate-800 pt-4">
                            <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center flex-shrink-0">
                                <Bot size={16} className="text-white" />
                            </div>
                            <div className="flex-1">
                                <p className="text-slate-300 whitespace-pre-wrap">{turn.agent}</p>
                            </div>
                        </div>
                    </div>
                )))}
        </div>
    );
}

export default HistoryView;
