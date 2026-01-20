import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Send, User, Bot, Mic, Volume2, VolumeX, Pause, Play, Camera, X } from 'lucide-react';
import { encodeWAV } from '../utils/wavEncoder';

const API_BASE = import.meta.env.VITE_POCKET_API_BASE || 'http://localhost:8000';
const API_KEY = import.meta.env.VITE_POCKET_API_KEY;

function ChatInterface() {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [voiceEnabled, setVoiceEnabled] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [cameraActive, setCameraActive] = useState(false);
    const [isRecordingVideo, setIsRecordingVideo] = useState(false);
    const recognitionRef = useRef(null);
    const messagesEndRef = useRef(null);
    const synthRef = useRef(null);
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const audioContextRef = useRef(null);
    const audioSamplesRef = useRef([]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Fetch history on mount
    useEffect(() => {
        const loadHistory = async () => {
            try {
                const headers = API_KEY ? { 'X-Pocket-Key': API_KEY } : {};
                const res = await axios.get(`${API_BASE}/history`, { headers });

                if (res.data && res.data.length > 0) {
                    const historyMsgs = [];
                    res.data.forEach(turn => {
                        historyMsgs.push({ role: 'user', text: turn.user });
                        historyMsgs.push({
                            role: 'assistant',
                            text: turn.agent,
                            details: { intent: turn.intent }
                        });
                    });
                    setMessages(historyMsgs);
                } else {
                    setMessages([{ role: 'assistant', text: 'Hello! I am Pocket AI. How can I help you today?' }]);
                }
            } catch (err) {
                console.error("Failed to load history", err);
                setMessages([{ role: 'assistant', text: 'Hello! I am Pocket AI. How can I help you today?' }]);
            }
        };
        loadHistory();
    }, []);

    // Initialize TTS only (removed Web Speech API)
    useEffect(() => {
        if ('speechSynthesis' in window) {
            synthRef.current = window.speechSynthesis;
        }

        return () => {
            if (synthRef.current) {
                synthRef.current.cancel();
            }
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
            if (audioContextRef.current) {
                audioContextRef.current.close();
            }
        };
    }, []);

    // Attach stream to video element when camera becomes active
    useEffect(() => {
        if (cameraActive && videoRef.current && streamRef.current) {
            videoRef.current.srcObject = streamRef.current;
        }
    }, [cameraActive]);

    // Diagnostic on load
    useEffect(() => {
        console.error("--- POCKET AI FRONTEND v1.2 LOADED ---");
    }, []);

    const sendMessage = async (e, overrideText = null) => {
        if (e) e.preventDefault();
        const textToSend = overrideText || input;
        if (!textToSend.trim()) return;

        const userMsg = { role: 'user', text: textToSend };
        setMessages(prev => [...prev, userMsg]);
        if (!overrideText) setInput('');
        setLoading(true);

        try {
            const headers = API_KEY ? { 'X-Pocket-Key': API_KEY } : {};
            const res = await axios.post(
                `${API_BASE}/command`,
                { text: userMsg.text },
                { headers }
            );
            const aiMsg = {
                role: 'assistant',
                text: res.data.status === 'error' ? (res.data.message || "Something went wrong.") : (res.data.response_text || "I've handled that for you!"),
                details: res.data
            };
            setMessages(prev => [...prev, aiMsg]);

            // Speak the response
            speakText(aiMsg.text);
        } catch (err) {
            setMessages(prev => [...prev, { role: 'assistant', text: 'Error processing command.' }]);
        } finally {
            setLoading(false);
        }
    };

    const handleExpand = () => {
        sendMessage(null, "Please expand on the last answer with more details.");
    };

    const speakText = (text) => {
        if (!voiceEnabled) return;

        if (synthRef.current && 'speechSynthesis' in window) {
            // Cancel any ongoing speech
            synthRef.current.cancel();
            setIsPaused(false);

            // Remove [Expand Answer] from speech
            const cleanText = text.replace(/\[Expand Answer\]/g, "").trim();

            const utterance = new SpeechSynthesisUtterance(cleanText);
            utterance.lang = 'en-US';
            utterance.rate = 1.0;
            utterance.pitch = 1.0;
            utterance.volume = 1.0;

            utterance.onstart = () => setIsSpeaking(true);
            utterance.onend = () => {
                setIsSpeaking(false);
                setIsPaused(false);
            };
            utterance.onerror = () => {
                setIsSpeaking(false);
                setIsPaused(false);
            };

            synthRef.current.speak(utterance);
        }
    };

    const toggleVoice = () => {
        const newState = !voiceEnabled;
        setVoiceEnabled(newState);
        if (!newState && synthRef.current) {
            synthRef.current.cancel();
            setIsSpeaking(false);
            setIsPaused(false);
        }
    };

    const togglePause = () => {
        if (synthRef.current) {
            if (isPaused) {
                synthRef.current.resume();
                setIsPaused(false);
                setIsSpeaking(true);
            } else {
                synthRef.current.pause();
                setIsPaused(true);
                setIsSpeaking(false);
            }
        }
    };

    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' }
            });

            // Store stream and activate UI
            streamRef.current = stream;
            setCameraActive(true);

            // Note: Stream attachment happens in useEffect now
        } catch (err) {
            console.error('Camera access error:', err);
            alert('Unable to access camera. Please check permissions.');
        }
    };

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        setCameraActive(false);
    };

    const captureAndAnalyze = async () => {
        if (!videoRef.current || !canvasRef.current) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0);

        canvas.toBlob(async (blob) => {
            stopCamera();
            setLoading(true);

            // Add user message with image indicator
            const userMsg = { role: 'user', text: '📷 [Image captured]' };
            setMessages(prev => [...prev, userMsg]);

            try {
                const formData = new FormData();
                formData.append('image', blob);
                formData.append('prompt', 'What do you see in this image?');

                const headers = API_KEY ? { 'X-Pocket-Key': API_KEY } : {};
                const res = await axios.post(
                    `${API_BASE}/camera/analyze`,
                    formData,
                    { headers }
                );

                const aiMsg = {
                    role: 'assistant',
                    text: res.data.analysis || 'No analysis returned',
                    details: { intent: { type: 'camera_vision' } }
                };
                setMessages(prev => [...prev, aiMsg]);

                // Speak the response
                speakText(aiMsg.text);
            } catch (err) {
                console.error('Analysis error:', err);
                setMessages(prev => [...prev, {
                    role: 'assistant',
                    text: 'Error: Unable to analyze image. Make sure Ollama is running with llava-phi3 model.'
                }]);
            } finally {
                setLoading(false);
            }
        }, 'image/jpeg', 0.8);
    };

    const stopVideoRecording = () => {
        if (mediaRecorderRef.current && isRecordingVideo) {
            mediaRecorderRef.current.stop();
            setIsRecordingVideo(false);
        }
    };

    const startVideoRecording = () => {
        if (!streamRef.current) return;

        try {
            const mediaRecorder = new MediaRecorder(streamRef.current);
            const videoChunks = [];

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    videoChunks.push(event.data);
                }
            };

            mediaRecorder.onstop = async () => {
                const videoBlob = new Blob(videoChunks, { type: 'video/webm' });
                setLoading(true);

                // Add user message with video indicator
                const userMsg = { role: 'user', text: '🎥 [Video captured - analyzing multiple frames]' };
                setMessages(prev => [...prev, userMsg]);

                // Helper to capture a frame from a blob at a specific time
                const captureFrameAt = async (blob, time) => {
                    return new Promise((resolve) => {
                        const video = document.createElement('video');
                        video.src = URL.createObjectURL(blob);
                        video.muted = true;
                        video.playsInline = true;

                        video.onloadeddata = () => {
                            video.currentTime = time;
                        };

                        video.onseeked = () => {
                            const canvas = document.createElement('canvas');
                            canvas.width = video.videoWidth;
                            canvas.height = video.videoHeight;
                            const ctx = canvas.getContext('2d');
                            ctx.drawImage(video, 0, 0);

                            canvas.toBlob((frameBlob) => {
                                resolve(frameBlob);
                                URL.revokeObjectURL(video.src);
                            }, 'image/jpeg', 0.8);
                        };

                        video.onerror = () => {
                            resolve(null);
                        };
                    });
                };

                // Create a temporary video to get duration
                const tempVideo = document.createElement('video');
                tempVideo.src = URL.createObjectURL(videoBlob);
                tempVideo.onloadedmetadata = async () => {
                    const duration = tempVideo.duration;
                    const frameTimes = [0.5, duration / 2, duration * 0.9];
                    const frames = [];

                    for (const time of frameTimes) {
                        const frame = await captureFrameAt(videoBlob, Math.min(time, duration));
                        if (frame) frames.push(frame);
                    }

                    URL.revokeObjectURL(tempVideo.src);

                    try {
                        const formData = new FormData();
                        // Append multiple frames with the same key 'image'
                        frames.forEach(f => formData.append('image', f));
                        formData.append('prompt', 'I have provided three frames from a video. Please analyze what happened across this video sequence.');

                        const headers = API_KEY ? { 'X-Pocket-Key': API_KEY } : {};
                        const res = await axios.post(
                            `${API_BASE}/camera/analyze`,
                            formData,
                            { headers }
                        );

                        const aiMsg = {
                            role: 'assistant',
                            text: res.data.analysis || 'No analysis returned',
                            details: { intent: { type: 'camera_vision' } }
                        };
                        setMessages(prev => [...prev, aiMsg]);
                        speakText(aiMsg.text);
                    } catch (err) {
                        console.error('Analysis error:', err);
                        setMessages(prev => [...prev, {
                            role: 'assistant',
                            text: 'Error: Unable to analyze video context.'
                        }]);
                    } finally {
                        setLoading(false);
                        stopCamera();
                    }
                };
            };

            mediaRecorderRef.current = mediaRecorder;
            mediaRecorder.start();
            setIsRecordingVideo(true);

            // Removed auto-stop, now manual
        } catch (err) {
            console.error('Video recording error:', err);
            alert('Unable to record video.');
        }
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;

            const audioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
            audioContextRef.current = audioContext;

            const source = audioContext.createMediaStreamSource(stream);
            const processor = audioContext.createScriptProcessor(4096, 1, 1);

            audioSamplesRef.current = [];

            processor.onaudioprocess = (e) => {
                const inputData = e.inputBuffer.getChannelData(0);
                // Make a copy of the samples
                audioSamplesRef.current.push(new Float32Array(inputData));
            };

            source.connect(processor);
            processor.connect(audioContext.destination);

            recognitionRef.current = processor;
            setIsRecording(true);
        } catch (err) {
            console.error('Microphone access error:', err);
            alert('Unable to access microphone. Please check permissions.');
        }
    };

    const stopRecording = async () => {
        if (recognitionRef.current && isRecording) {
            setIsRecording(false);

            const processor = recognitionRef.current;
            processor.onaudioprocess = null;
            processor.disconnect();

            if (audioContextRef.current) {
                const finalSamples = flattenSamples(audioSamplesRef.current);
                console.log(`Recording stopped. Samples count: ${finalSamples.length}`);
                const audioBlob = encodeWAV(finalSamples, 16000);
                console.log(`Audio Blob created: ${audioBlob.size} bytes, type: ${audioBlob.type}`);

                // Stop tracks
                if (streamRef.current) {
                    streamRef.current.getTracks().forEach(track => track.stop());
                }

                // Send to backend
                await sendVoiceToBackend(audioBlob);

                audioContextRef.current.close();
                audioContextRef.current = null;
            }
        }
    };

    const flattenSamples = (chunks) => {
        let totalLength = 0;
        chunks.forEach(chunk => totalLength += chunk.length);
        const result = new Float32Array(totalLength);
        let offset = 0;
        chunks.forEach(chunk => {
            result.set(chunk, offset);
            offset += chunk.length;
        });
        return result;
    };

    const sendVoiceToBackend = async (audioBlob) => {
        setLoading(true);
        try {
            const formData = new FormData();
            formData.append('audio', audioBlob, 'recording.wav');

            const headers = API_KEY ? { 'X-Pocket-Key': API_KEY } : {};
            const res = await axios.post(
                `${API_BASE}/command/voice`,
                formData,
                { headers }
            );

            const transcript = res.data.transcript || '[Voice input]';
            const userMsg = { role: 'user', text: transcript };
            setMessages(prev => [...prev, userMsg]);

            const aiMsg = {
                role: 'assistant',
                text: res.data.status === 'error' ? (res.data.message || "Something went wrong.") : (res.data.response_text || "I've handled that for you!"),
                details: res.data
            };
            setMessages(prev => [...prev, aiMsg]);
            speakText(aiMsg.text);
        } catch (err) {
            console.error('Voice command error:', err);
            setMessages(prev => [...prev, {
                role: 'assistant',
                text: 'Error: Unable to process voice command. Make sure backend is running.'
            }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-[calc(100vh-100px)]">
            {/* Listening Indicator */}
            {isRecording && (
                <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-[60] bg-red-600 text-white px-6 py-3 rounded-full shadow-lg animate-pulse flex items-center gap-2">
                    <div className="w-3 h-3 bg-white rounded-full animate-ping"></div>
                    <span className="font-semibold">🎤 Listening... (Click mic to stop)</span>
                </div>
            )}

            {/* Camera Modal - Fixed for visibility */}
            {cameraActive && (
                <div
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        width: '100vw',
                        height: '100vh',
                        zIndex: 99999,
                        backgroundColor: 'rgba(0, 0, 0, 0.95)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'auto'
                    }}
                >
                    <div
                        style={{
                            width: '90%',
                            maxWidth: '600px', // Reduced from 900px
                            backgroundColor: '#1e293b',
                            borderRadius: '16px',
                            padding: '24px',
                            border: '3px solid #3B82F6',
                            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
                        }}
                    >
                        {/* Header */}
                        <div style={{
                            backgroundColor: '#3B82F6',
                            color: 'white',
                            padding: '16px',
                            borderRadius: '12px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '20px'
                        }}>
                            <h2 style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>📷 Camera View</h2>
                            <button
                                onClick={stopCamera}
                                style={{
                                    backgroundColor: '#dc2626',
                                    color: 'white',
                                    padding: '10px 20px',
                                    borderRadius: '8px',
                                    border: 'none',
                                    fontWeight: 'bold',
                                    cursor: 'pointer',
                                    fontSize: '14px'
                                }}
                                onMouseOver={(e) => e.target.style.backgroundColor = '#b91c1c'}
                                onMouseOut={(e) => e.target.style.backgroundColor = '#dc2626'}
                            >
                                ✖ CLOSE
                            </button>
                        </div>

                        {/* Video Preview */}
                        <div style={{
                            backgroundColor: '#000',
                            borderRadius: '12px',
                            marginBottom: '20px',
                            minHeight: '400px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            overflow: 'hidden'
                        }}>
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                muted
                                style={{
                                    width: '100%',
                                    borderRadius: '12px',
                                    minHeight: '300px', // Reduced height
                                    maxHeight: '400px', // Reduced height
                                    objectFit: 'contain'
                                }}
                            />
                        </div>

                        {isRecordingVideo && (
                            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                                <div style={{
                                    display: 'inline-block',
                                    backgroundColor: '#dc2626',
                                    color: 'white',
                                    padding: '10px 20px',
                                    borderRadius: '20px',
                                    fontWeight: 'bold',
                                    animation: 'pulse 1s infinite'
                                }}>
                                    🔴 RECORDING...
                                </div>
                            </div>
                        )}

                        {/* Buttons */}
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(3, 1fr)',
                            gap: '16px'
                        }}>
                            <button
                                onClick={captureAndAnalyze}
                                disabled={loading || isRecordingVideo}
                                style={{
                                    backgroundColor: loading || isRecordingVideo ? '#6b7280' : '#3B82F6',
                                    color: 'white',
                                    padding: '20px',
                                    borderRadius: '12px',
                                    border: 'none',
                                    fontWeight: 'bold',
                                    fontSize: '16px',
                                    cursor: loading || isRecordingVideo ? 'not-allowed' : 'pointer',
                                    transition: 'all 0.2s'
                                }}
                                onMouseOver={(e) => {
                                    if (!loading && !isRecordingVideo) e.target.style.backgroundColor = '#2563eb';
                                }}
                                onMouseOut={(e) => {
                                    if (!loading && !isRecordingVideo) e.target.style.backgroundColor = '#3B82F6';
                                }}
                            >
                                📸<br />CAPTURE PHOTO
                            </button>
                            <button
                                onClick={isRecordingVideo ? stopVideoRecording : startVideoRecording}
                                disabled={loading}
                                style={{
                                    backgroundColor: loading ? '#6b7280' : (isRecordingVideo ? '#dc2626' : '#9333ea'),
                                    color: 'white',
                                    padding: '20px',
                                    borderRadius: '12px',
                                    border: 'none',
                                    fontWeight: 'bold',
                                    fontSize: '16px',
                                    cursor: loading ? 'not-allowed' : 'pointer',
                                    transition: 'all 0.2s'
                                }}
                                onMouseOver={(e) => {
                                    if (!loading) e.target.style.backgroundColor = isRecordingVideo ? '#b91c1c' : '#7c3aed';
                                }}
                                onMouseOut={(e) => {
                                    if (!loading) e.target.style.backgroundColor = isRecordingVideo ? '#dc2626' : '#9333ea';
                                }}
                            >
                                {isRecordingVideo ? (
                                    <>⏹<br />STOP</>
                                ) : (
                                    <>🎥<br />RECORD VIDEO</>
                                )}
                            </button>
                            <button
                                onClick={stopCamera}
                                style={{
                                    backgroundColor: '#dc2626',
                                    color: 'white',
                                    padding: '20px',
                                    borderRadius: '12px',
                                    border: 'none',
                                    fontWeight: 'bold',
                                    fontSize: '16px',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s'
                                }}
                                onMouseOver={(e) => e.target.style.backgroundColor = '#b91c1c'}
                                onMouseOut={(e) => e.target.style.backgroundColor = '#dc2626'}
                            >
                                ✖<br />CLOSE
                            </button>
                        </div>
                    </div>
                </div>
            )}
            <canvas ref={canvasRef} style={{ display: 'none' }} />

            {/* Toolbar */}
            <div className="flex justify-end px-4 pb-2 border-b border-slate-800 mb-2 gap-2">
                <button
                    onClick={toggleVoice}
                    className={`p-2 rounded-lg flex items-center gap-2 text-sm transition ${voiceEnabled ? 'bg-blue-600/20 text-blue-400' : 'text-slate-500 hover:text-slate-300'}`}
                    title={voiceEnabled ? "Voice Output On" : "Voice Output Off"}
                >
                    {voiceEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                    <span>{voiceEnabled ? "Voice On" : "Voice Off"}</span>
                </button>

                {voiceEnabled && (isSpeaking || isPaused) && (
                    <button
                        onClick={togglePause}
                        className="p-2 rounded-lg text-slate-300 hover:bg-slate-800 transition"
                        title={isPaused ? "Resume" : "Pause"}
                    >
                        {isPaused ? <Play size={18} /> : <Pause size={18} />}
                    </button>
                )}
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                {messages.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`flex max-w-[80%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'} items-start gap-3`}>
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-blue-600' : 'bg-emerald-600'}`}>
                                {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                            </div>
                            <div className={`p-4 rounded-lg ${msg.role === 'user' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-200'}`}>
                                <div className="flex items-start gap-2">
                                    <p className="whitespace-pre-wrap flex-1">
                                        {msg.text.replace(/\[Expand Answer\]/g, "")}
                                    </p>
                                    {msg.role === 'assistant' && isSpeaking && idx === messages.length - 1 && (
                                        <div className="text-blue-400 animate-pulse">🔊</div>
                                    )}
                                </div>
                                {msg.role === 'assistant' && msg.text.includes("[Expand Answer]") && (
                                    <button
                                        onClick={handleExpand}
                                        className="mt-3 text-xs bg-blue-600/20 text-blue-400 px-3 py-1.5 rounded hover:bg-blue-600/30 transition flex items-center gap-1"
                                    >
                                        <span>Expand Answer</span>
                                    </button>
                                )}
                                {msg.details && (
                                    <div className="mt-2 text-xs text-slate-400 border-t border-slate-700 pt-2 font-mono">
                                        Intent: {msg.details.intent?.type}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
                {loading && (
                    <div className="flex justify-start">
                        <div className="bg-slate-800 p-4 rounded-lg text-slate-400 text-sm animate-pulse">
                            Thinking...
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            <form onSubmit={(e) => sendMessage(e)} className="mt-4 flex gap-2">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type a command (e.g., 'Add task to buy milk')..."
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                />
                <button
                    type="button"
                    onClick={cameraActive ? stopCamera : startCamera}
                    className={`p-3 rounded-lg border border-slate-700 text-white transition ${cameraActive ? 'bg-red-600 hover:bg-red-700 ring-2 ring-red-400 ring-offset-2 ring-offset-slate-900' : 'bg-slate-800 hover:bg-slate-700'}`}
                    title={cameraActive ? 'Close camera' : 'Open camera'}
                >
                    <Camera size={20} />
                </button>
                <button
                    type="button"
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`p-3 rounded-lg border border-slate-700 text-white transition ${isRecording ? 'bg-red-600 hover:bg-red-700 ring-2 ring-red-400 ring-offset-2 ring-offset-slate-900' : 'bg-slate-800 hover:bg-slate-700'}`}
                    title={isRecording ? 'Stop recording (click again)' : 'Click to speak'}
                >
                    <Mic size={20} className={isRecording ? 'animate-pulse' : ''} />
                </button>
                <button
                    type="submit"
                    disabled={loading}
                    className="bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-lg transition disabled:opacity-50"
                >
                    <Send size={20} />
                </button>
            </form>
        </div>
    );
}

export default ChatInterface;
