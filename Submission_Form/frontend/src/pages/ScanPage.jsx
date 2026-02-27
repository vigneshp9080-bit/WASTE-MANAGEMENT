import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UploadCloud, Image as ImageIcon, Camera, Loader2, Sparkles, RefreshCw, Info } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function ScanPage() {
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const fileInputRef = useRef(null);

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile && droppedFile.type.startsWith('image/')) {
            handleFile(droppedFile);
        } else {
            toast.error('Please upload an image file.');
        }
    };

    const handleFileInput = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) handleFile(selectedFile);
    };

    const handleFile = (selectedFile) => {
        setFile(selectedFile);
        const reader = new FileReader();
        reader.onload = () => setPreview(reader.result);
        reader.readAsDataURL(selectedFile);
        setResult(null); // Reset result on new image
    };

    const classifyWaste = async () => {
        if (!file) {
            toast.error('Please select an image first.');
            return;
        }

        setLoading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            // API call to backend classification endpoint
            // Mocked delay to simulate AI processing for UI demonstration
            const response = await api.post('/classify', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setResult(response.data);
            toast.success('Classification complete!');
        } catch (error) {
            toast.error('Classification failed. Try again.');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const resetScan = () => {
        setFile(null);
        setPreview(null);
        setResult(null);
    };

    return (
        <div className="w-full flex flex-col items-center justify-center min-h-[85vh] py-8">
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="w-full max-w-3xl glass-card p-6 md:p-10 relative overflow-hidden"
            >
                <div className="absolute -top-32 -right-32 w-64 h-64 bg-cyan-500/10 blur-[80px] rounded-full pointer-events-none"></div>
                <div className="absolute -bottom-32 -left-32 w-64 h-64 bg-green-500/10 blur-[80px] rounded-full pointer-events-none"></div>

                <div className="text-center mb-10 relative z-10">
                    <div className="inline-flex justify-center items-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500/20 to-green-500/20 mb-4 border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
                        <Camera className="w-8 h-8 text-cyan-400" />
                    </div>
                    <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white mb-2">AI Waste Scanner</h2>
                    <p className="text-slate-400">Upload or snap a photo of the waste to instantly classify it.</p>
                </div>

                <AnimatePresence mode="wait">
                    {!result ? (
                        <motion.div
                            key="upload"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            className="relative z-10"
                        >
                            <div
                                className={`w-full flex flex-col items-center justify-center p-10 border-2 border-dashed rounded-3xl transition-all duration-300 ${preview ? 'border-cyan-500/50 bg-cyan-500/5' : 'border-slate-600 bg-white/5 hover:border-cyan-400 hover:bg-white/10'}`}
                                onDragOver={handleDragOver}
                                onDrop={handleDrop}
                                onClick={() => !preview && fileInputRef.current?.click()}
                            >
                                <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    ref={fileInputRef}
                                    onChange={handleFileInput}
                                />

                                {preview ? (
                                    <div className="w-full relative rounded-2xl overflow-hidden shadow-2xl group">
                                        <img src={preview} alt="Upload preview" className="w-full max-h-[400px] object-contain bg-slate-900/50 rounded-2xl z-0" />
                                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                                            <button onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }} className="btn-secondary px-4 py-2 flex items-center gap-2">
                                                <RefreshCw className="w-4 h-4" /> Change Image
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center text-center cursor-pointer">
                                        <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-6 shadow-[0_0_20px_rgba(0,0,0,0.3)]">
                                            <UploadCloud className="w-10 h-10 text-cyan-400" />
                                        </div>
                                        <span className="text-xl font-bold text-white mb-2">Drag & Drop Image</span>
                                        <span className="text-slate-400 text-sm mb-4">or click to browse from device</span>
                                        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                                            <ImageIcon className="w-4 h-4" /> JPEG, PNG, WEBP up to 5MB
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="mt-8 flex justify-center">
                                <button
                                    onClick={classifyWaste}
                                    disabled={!file || loading}
                                    className="btn-primary w-full max-w-md py-4 text-lg font-bold flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed group relative"
                                >
                                    <div className="absolute inset-0 bg-white/20 blur-md rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                    {loading ? (
                                        <>
                                            <Loader2 className="w-6 h-6 animate-spin text-white" />
                                            Analyzing Image...
                                        </>
                                    ) : (
                                        <>
                                            <Sparkles className="w-6 h-6 text-white" />
                                            Classify Waste
                                        </>
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="result"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="relative z-10 w-full flex flex-col items-center"
                        >
                            <div className="w-full max-w-md glass-card bg-slate-900 border-cyan-500/30 p-8 shadow-[0_0_40px_rgba(6,182,212,0.2)]">
                                <div className="text-center mb-6 relative">
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-green-500/20 blur-[50px] rounded-full"></div>
                                    <h3 className="text-xl text-slate-400 uppercase tracking-widest font-semibold mb-2">Detected Type</h3>
                                    <div className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-cyan-400 drop-shadow-[0_0_10px_rgba(74,222,128,0.8)] relative z-10">
                                        {result.waste_type}
                                    </div>
                                </div>

                                <div className="mb-8">
                                    <div className="flex justify-between text-sm font-medium mb-2">
                                        <span className="text-slate-300">AI Confidence</span>
                                        <span className="text-cyan-400">{result.confidence}%</span>
                                    </div>
                                    <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden shadow-inner">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${result.confidence}%` }}
                                            transition={{ duration: 1.5, ease: "easeOut" }}
                                            className="bg-gradient-to-r from-green-400 to-cyan-400 h-full rounded-full relative"
                                        >
                                            <div className="absolute inset-0 bg-white/30 w-full h-full animate-[shimmer_2s_infinite] -translate-x-full"></div>
                                        </motion.div>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 flex gap-4 items-start">
                                        <div className="bg-cyan-500/20 p-2 rounded-lg mt-1"><Sparkles className="w-5 h-5 text-cyan-400" /></div>
                                        <div>
                                            <h4 className="text-white font-bold mb-1">Next Action</h4>
                                            <p className="text-slate-300 text-sm">{result.next_action}</p>
                                        </div>
                                    </div>

                                    <div className="bg-green-900/30 border border-green-500/20 rounded-xl p-4 flex gap-4 items-start">
                                        <div className="bg-green-500/20 p-2 rounded-lg mt-1"><Info className="w-5 h-5 text-green-400" /></div>
                                        <div>
                                            <h4 className="text-white font-bold mb-1 text-green-400 drop-shadow-[0_0_5px_rgba(74,222,128,0.5)]">Eco Guidance</h4>
                                            <p className="text-green-300/80 text-sm">{result.eco_guidance}</p>
                                        </div>
                                    </div>
                                </div>

                                {result.points_awarded && (
                                    <div className="mt-6 text-center text-sm font-medium text-slate-400 bg-white/5 py-3 rounded-xl border border-white/5 border-dashed">
                                        You earned <span className="text-cyan-400 font-bold mx-1">+{result.points_awarded}</span> reward points!
                                    </div>
                                )}

                                <button
                                    onClick={resetScan}
                                    className="w-full mt-8 btn-secondary py-3 flex items-center justify-center gap-2"
                                >
                                    <RefreshCw className="w-5 h-5" /> Scan Another Item
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>

            <style jsx>{`
        @keyframes shimmer {
          100% {
            transform: translateX(100%);
          }
        }
      `}</style>
        </div>
    );
}
