import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Activity, MessageSquare, Settings, Mic, History } from 'lucide-react';

// Components
import StatusPanel from './components/StatusPanel';
import ChatInterface from './components/ChatInterface';
import HistoryView from './components/HistoryView';
import SettingsView from './components/SettingsView';

// API config
const API_BASE = import.meta.env.VITE_POCKET_API_BASE || 'http://localhost:8000';
const API_KEY = import.meta.env.VITE_POCKET_API_KEY;

function App() {
    const [config, setConfig] = useState(null);
    const [activeTab, setActiveTab] = useState('chat');

    useEffect(() => {
        fetchConfig();
    }, []);

    const fetchConfig = async () => {
        try {
            const headers = API_KEY ? { 'X-Pocket-Key': API_KEY } : {};
            const res = await axios.get(`${API_BASE}/config`, { headers });
            setConfig(res.data);
        } catch (err) {
            console.error("Failed to fetch config", err);
        }
    };

    return (
        <div className="min-h-screen flex flex-col md:flex-row">
            {/* Sidebar */}
            <div className="w-full md:w-64 bg-slate-900 p-4 border-r border-slate-800">
                <h1 className="text-2xl font-bold text-blue-400 mb-8">POCKET-AI</h1>

                <nav className="space-y-2">
                    <button
                        onClick={() => setActiveTab('chat')}
                        className={`w-full flex items-center space-x-2 p-3 rounded transition ${activeTab === 'chat' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
                    >
                        <MessageSquare size={20} />
                        <span>Chat</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('status')}
                        className={`w-full flex items-center space-x-2 p-3 rounded transition ${activeTab === 'status' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
                    >
                        <Activity size={20} />
                        <span>Status</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('history')}
                        className={`w-full flex items-center space-x-2 p-3 rounded transition ${activeTab === 'history' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
                    >
                        <History size={20} />
                        <span>History</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('settings')}
                        className={`w-full flex items-center space-x-2 p-3 rounded transition ${activeTab === 'settings' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
                    >
                        <Settings size={20} />
                        <span>Settings</span>
                    </button>
                </nav>

                <div className="mt-auto pt-8">
                    <div className="bg-slate-800 p-3 rounded text-xs text-slate-400">
                        Profile: <span className="text-white font-mono">{config?.profile || 'Loading...'}</span>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 bg-slate-950 p-4 md:p-8 overflow-y-auto">
                {activeTab === 'chat' && <ChatInterface />}
                {activeTab === 'status' && <StatusPanel config={config} />}
                {activeTab === 'history' && <HistoryView />}
                {activeTab === 'settings' && <SettingsView config={config} onUpdateConfig={setConfig} />}
            </div>
        </div>
    );
}

export default App;
