import React, { useState, useRef } from 'react';
import axios from 'axios';
import { Camera, Upload, X, Loader, Image as ImageIcon } from 'lucide-react';

const API_BASE = import.meta.env.VITE_POCKET_API_BASE || 'http://localhost:8000';
const API_KEY = import.meta.env.VITE_POCKET_API_KEY;

function CameraView() {
    const [capturedImage, setCapturedImage] = useState(null);
    const [analysis, setAnalysis] = useState('');
    const [loading, setLoading] = useState(false);
    const [cameraActive, setCameraActive] = useState(false);
    const [prompt, setPrompt] = useState('What do you see in this image?');

    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const fileInputRef = useRef(null);
    const streamRef = useRef(null);

    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' }
            });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                streamRef.current = stream;
                setCameraActive(true);
            }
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

    const capturePhoto = () => {
        if (!videoRef.current || !canvasRef.current) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0);

        canvas.toBlob((blob) => {
            setCapturedImage(blob);
            stopCamera();
        }, 'image/jpeg', 0.8);
    };

    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            setCapturedImage(file);
            setAnalysis('');
        }
    };

    const analyzeImage = async () => {
        if (!capturedImage) return;

        setLoading(true);
        setAnalysis('');

        try {
            const formData = new FormData();
            formData.append('image', capturedImage);
            formData.append('prompt', prompt);

            const headers = API_KEY ? { 'X-Pocket-Key': API_KEY } : {};
            const res = await axios.post(
                `${API_BASE}/camera/analyze`,
                formData,
                { headers }
            );

            setAnalysis(res.data.analysis || 'No analysis returned');
        } catch (err) {
            console.error('Analysis error:', err);
            setAnalysis('Error: Unable to analyze image. Make sure Ollama is running with llava-phi3 model.');
        } finally {
            setLoading(false);
        }
    };

    const clearImage = () => {
        setCapturedImage(null);
        setAnalysis('');
        stopCamera();
    };

    const imageUrl = capturedImage ? URL.createObjectURL(capturedImage) : null;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            {/* Camera Active Indicator */}
            {cameraActive && (
                <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-[60] bg-blue-600 text-white px-6 py-3 rounded-full shadow-lg animate-pulse flex items-center gap-2">
                    <div className="w-3 h-3 bg-white rounded-full animate-ping"></div>
                    <span className="font-semibold">📷 Camera Active - Click 'Capture Photo' to take picture</span>
                </div>
            )}

            <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                    <Camera className="text-blue-400" />
                    Camera Mode
                </h2>
                <div className="text-xs text-slate-500 font-mono">llava-phi3</div>
            </div>

            {/* Camera Controls */}
            {!capturedImage && (
                <div className="bg-slate-900 rounded-lg p-6 border border-slate-800">
                    {!cameraActive ? (
                        <div className="flex flex-col items-center gap-4">
                            <button
                                onClick={startCamera}
                                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition"
                            >
                                <Camera size={20} />
                                Start Camera
                            </button>

                            <div className="text-slate-500">or</div>

                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-6 py-3 rounded-lg transition"
                            >
                                <Upload size={20} />
                                Upload Image
                            </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleFileUpload}
                                className="hidden"
                            />
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                className="w-full rounded-lg bg-black"
                            />
                            <div className="flex gap-2">
                                <button
                                    onClick={capturePhoto}
                                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition"
                                >
                                    Capture Photo
                                </button>
                                <button
                                    onClick={stopCamera}
                                    className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg transition"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    )}
                    <canvas ref={canvasRef} className="hidden" />
                </div>
            )}

            {/* Captured Image */}
            {capturedImage && (
                <div className="bg-slate-900 rounded-lg p-6 border border-slate-800 space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                            <ImageIcon size={20} className="text-blue-400" />
                            Captured Image
                        </h3>
                        <button
                            onClick={clearImage}
                            className="text-slate-400 hover:text-white transition"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <img
                        src={imageUrl}
                        alt="Captured"
                        className="w-full rounded-lg border border-slate-700"
                    />

                    <div className="space-y-2">
                        <label className="text-sm text-slate-400">Question (optional):</label>
                        <input
                            type="text"
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder="What do you see in this image?"
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
                        />
                    </div>

                    <button
                        onClick={analyzeImage}
                        disabled={loading}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {loading ? (
                            <>
                                <Loader size={20} className="animate-spin" />
                                Analyzing...
                            </>
                        ) : (
                            'Analyze Image'
                        )}
                    </button>
                </div>
            )}

            {/* Analysis Results */}
            {analysis && (
                <div className="bg-slate-900 rounded-lg p-6 border border-slate-800">
                    <h3 className="text-lg font-semibold text-white mb-4">Analysis Result</h3>
                    <div className="bg-slate-800 rounded-lg p-4 text-slate-200 whitespace-pre-wrap">
                        {analysis}
                    </div>
                </div>
            )}
        </div>
    );
}

export default CameraView;
