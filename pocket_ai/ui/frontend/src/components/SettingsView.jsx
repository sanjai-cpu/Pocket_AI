import React, { useState } from 'react';
import { Settings, Save, Brain, Volume2, Shield } from 'lucide-react';

function SettingsView({ config, onUpdateConfig }) {
    const [localConfig, setLocalConfig] = useState(config || {
        profile: 'OFFLINE_ONLY',
        api: { require_auth: true }
    });

    const handleSave = () => {
        // In a real app, this would call a backend API
        // For now, we'll simulate it
        alert('Settings saved locally! (Backend persistence coming soon)');
        if (onUpdateConfig) onUpdateConfig(localConfig);
    };

    return (
        <div className="space-y-6 max-w-4xl">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-white">Application Settings</h2>
                <button
                    onClick={handleSave}
                    className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition"
                >
                    <Save size={18} />
                    <span>Save Changes</span>
                </button>
            </div>

            <div className="grid grid-cols-1 gap-6">
                {/* AI Model Settings */}
                <div className="bg-slate-900 p-6 rounded-lg border border-slate-800">
                    <div className="flex items-center space-x-3 mb-6">
                        <Brain className="text-purple-400" />
                        <h3 className="text-lg font-semibold text-white">AI Intelligence</h3>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-slate-400 text-sm mb-2">Preferred Model</label>
                            <select
                                className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg p-2.5 outline-none focus:border-blue-500"
                                value={localConfig?.model || 'phi3:mini'}
                                onChange={(e) => setLocalConfig({ ...localConfig, model: e.target.value })}
                            >
                                <option value="phi3:mini">Phi-3 Mini (Fast, Offline)</option>
                                <option value="llama3:8b">Llama 3 8B (Smart, requires 16GB RAM)</option>
                                <option value="mistral">Mistral 7B (Balanced)</option>
                            </select>
                            <p className="mt-2 text-xs text-slate-500 italic">Note: Models must be pulled via Ollama before use.</p>
                        </div>
                    </div>
                </div>

                {/* Voice Settings */}
                <div className="bg-slate-900 p-6 rounded-lg border border-slate-800">
                    <div className="flex items-center space-x-3 mb-6">
                        <Volume2 className="text-blue-400" />
                        <h3 className="text-lg font-semibold text-white">Voice & Audio</h3>
                    </div>

                    <div className="space-y-4">
                        <div className="flex justify-between items-center bg-slate-800/50 p-4 rounded-lg">
                            <div>
                                <div className="text-white font-medium">Text-to-Speech</div>
                                <div className="text-sm text-slate-400">AI will talk back after every message</div>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" className="sr-only peer" defaultChecked={true} />
                                <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                            </label>
                        </div>
                    </div>
                </div>

                {/* Privacy Profile */}
                <div className="bg-slate-900 p-6 rounded-lg border border-slate-800">
                    <div className="flex items-center space-x-3 mb-6">
                        <Shield className="text-green-400" />
                        <h3 className="text-lg font-semibold text-white">Privacy & Policy</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <button
                            onClick={() => setLocalConfig({ ...localConfig, profile: 'OFFLINE_ONLY' })}
                            className={`p-4 rounded-lg border text-left transition ${localConfig.profile === 'OFFLINE_ONLY' ? 'border-blue-500 bg-blue-500/10' : 'border-slate-800 bg-slate-800/50 hover:bg-slate-800'}`}
                        >
                            <div className="text-white font-bold mb-1">Offline Only</div>
                            <div className="text-xs text-slate-400">Nothing leaves your device. Maximum privacy.</div>
                        </button>

                        <button
                            onClick={() => setLocalConfig({ ...localConfig, profile: 'HYBRID' })}
                            className={`p-4 rounded-lg border text-left transition ${localConfig.profile === 'HYBRID' ? 'border-blue-500 bg-blue-500/10' : 'border-slate-800 bg-slate-800/50 hover:bg-slate-800'}`}
                        >
                            <div className="text-white font-bold mb-1">Hybrid</div>
                            <div className="text-xs text-slate-400">Optimized performance using cloud where allowed.</div>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default SettingsView;
