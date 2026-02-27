import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Send, X, Bot, User, Leaf, Recycle, Trash2, Sparkles } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const wasteIcon = (ctx) => {
    if (!ctx) return <Bot className="w-4 h-4" />;
    if (ctx.toLowerCase().includes('organic')) return <Leaf className="w-4 h-4 text-green-400" />;
    if (ctx.toLowerCase().includes('plastic')) return <Recycle className="w-4 h-4 text-blue-400" />;
    return <Trash2 className="w-4 h-4 text-orange-400" />;
};

const TypingDots = () => (
    <div className="flex items-center gap-1 px-4 py-3">
        {[0, 1, 2].map(i => (
            <span key={i} className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
    </div>
);

export default function ChatPage() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        {
            id: 0,
            type: 'bot',
            text: "🌿 Hi! I'm your Eco System Assistant. Ask me anything about composting, recycling, or waste management!",
            timestamp: new Date().toISOString(),
        }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [historyLoaded, setHistoryLoaded] = useState(false);
    const bottomRef = useRef(null);

    // Load chat history on open
    useEffect(() => {
        if (isOpen && !historyLoaded) {
            api.get('/api/chat/history?limit=10')
                .then(res => {
                    const hist = res.data.history || [];
                    if (hist.length > 0) {
                        const formatted = hist.flatMap((h, i) => [
                            { id: `h-u-${i}`, type: 'user', text: h.user_message, timestamp: h.timestamp },
                            { id: `h-b-${i}`, type: 'bot', text: h.bot_reply, context: h.waste_context, timestamp: h.timestamp },
                        ]);
                        setMessages(prev => [prev[0], ...formatted]);
                    }
                    setHistoryLoaded(true);
                })
                .catch(() => setHistoryLoaded(true));
        }
    }, [isOpen, historyLoaded]);

    // Auto-scroll
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, loading]);

    const sendMessage = async () => {
        const text = input.trim();
        if (!text || loading) return;

        const userMsg = { id: Date.now(), type: 'user', text, timestamp: new Date().toISOString() };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setLoading(true);

        try {
            const res = await api.post('/api/chat', { message: text });
            const botMsg = {
                id: Date.now() + 1,
                type: 'bot',
                text: res.data.reply,
                context: res.data.waste_context,
                timestamp: res.data.timestamp,
            };
            setMessages(prev => [...prev, botMsg]);
        } catch (err) {
            const errMsg = {
                id: Date.now() + 1,
                type: 'bot',
                text: "⚠️ Couldn't reach the AI. Make sure Ollama is running (`ollama serve`) and try again.",
                timestamp: new Date().toISOString(),
            };
            setMessages(prev => [...prev, errMsg]);
            toast.error('AI unavailable');
        } finally {
            setLoading(false);
        }
    };

    const handleKey = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
    };

    const quickPrompts = [
        "How to compost banana peels?",
        "Where to recycle plastic bottles?",
        "Best way to reduce e-waste?",
    ];

    return (
        <>
            {/* Full page layout */}
            <div className="w-full flex flex-col gap-6 pb-10">
                {/* Header */}
                <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
                    className="flex items-start justify-between mt-4">
                    <div>
                        <h1 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
                            <Sparkles className="w-8 h-8 text-cyan-400 drop-shadow-[0_0_10px_rgba(6,182,212,0.7)]" />
                            AI Eco Assistant
                        </h1>
                        <p className="text-slate-400 mt-1">Powered by LLaMA 3 · Context-aware eco guidance</p>
                    </div>
                    <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/10 border border-green-500/30 text-green-400 text-sm font-medium">
                        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                        Ollama Connected
                    </div>
                </motion.div>

                {/* Chat Window */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                    className="flex flex-col glass-card overflow-hidden" style={{ height: 'calc(100vh - 280px)', minHeight: '450px' }}>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-thin scrollbar-thumb-white/10">
                        <AnimatePresence initial={false}>
                            {messages.map((msg) => (
                                <motion.div key={msg.id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                    className={`flex gap-3 ${msg.type === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>

                                    {/* Avatar */}
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1
                    ${msg.type === 'user'
                                            ? 'bg-cyan-500/20 border border-cyan-500/40'
                                            : 'bg-green-500/20 border border-green-500/40'}`}>
                                        {msg.type === 'user'
                                            ? <User className="w-4 h-4 text-cyan-400" />
                                            : wasteIcon(msg.context)}
                                    </div>

                                    {/* Bubble */}
                                    <div className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed
                    ${msg.type === 'user'
                                            ? 'bg-cyan-600/20 border border-cyan-500/30 text-slate-100 rounded-tr-sm'
                                            : 'bg-white/5 border border-white/10 text-slate-200 rounded-tl-sm'}`}>
                                        <p className="whitespace-pre-wrap">{msg.text}</p>
                                        {msg.context && msg.type === 'bot' && (
                                            <span className="mt-2 inline-block text-xs text-slate-500 border border-white/10 px-2 py-0.5 rounded-full">
                                                Context: {msg.context}
                                            </span>
                                        )}
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>

                        {loading && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
                                <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-green-500/20 border border-green-500/40">
                                    <Bot className="w-4 h-4 text-green-400" />
                                </div>
                                <div className="bg-white/5 border border-white/10 rounded-2xl rounded-tl-sm">
                                    <TypingDots />
                                </div>
                            </motion.div>
                        )}
                        <div ref={bottomRef} />
                    </div>

                    {/* Quick Prompts */}
                    <div className="px-6 pb-3 flex gap-2 flex-wrap border-t border-white/5 pt-3">
                        {quickPrompts.map(p => (
                            <button key={p} onClick={() => { setInput(p); }}
                                className="text-xs bg-white/5 hover:bg-cyan-500/10 border border-white/10 hover:border-cyan-500/30 text-slate-400 hover:text-cyan-400 px-3 py-1.5 rounded-full transition-all duration-200">
                                {p}
                            </button>
                        ))}
                    </div>

                    {/* Input Bar */}
                    <div className="p-4 border-t border-white/10">
                        <div className="flex gap-3 items-end">
                            <textarea
                                id="chat-input"
                                rows={1}
                                value={input}
                                onChange={e => setInput(e.target.value)}
                                onKeyDown={handleKey}
                                placeholder="Ask anything about eco-friendly waste management..."
                                className="flex-1 bg-white/5 border border-white/10 focus:border-cyan-500/50 rounded-xl px-4 py-3 text-sm text-slate-200 placeholder-slate-500 outline-none resize-none transition-colors duration-200"
                                style={{ minHeight: '48px', maxHeight: '120px' }}
                                onInput={e => {
                                    e.target.style.height = 'auto';
                                    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                                }}
                            />
                            <button
                                id="chat-send-btn"
                                onClick={sendMessage}
                                disabled={!input.trim() || loading}
                                className="w-12 h-12 flex items-center justify-center rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:bg-white/10 disabled:cursor-not-allowed transition-all duration-200 flex-shrink-0 group">
                                <Send className="w-5 h-5 text-white group-disabled:text-slate-500 transition-colors" />
                            </button>
                        </div>
                    </div>
                </motion.div>
            </div>

            {/* Floating Chat Button (for quick access from other pages) */}
            <div className="fixed bottom-6 right-6 z-50">
                <motion.button
                    id="floating-chat-btn"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsOpen(o => !o)}
                    className="w-14 h-14 rounded-full bg-gradient-to-br from-cyan-500 to-green-500 flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.4)] hover:shadow-[0_0_30px_rgba(6,182,212,0.6)] transition-shadow duration-300">
                    {isOpen ? <X className="w-6 h-6 text-white" /> : <MessageSquare className="w-6 h-6 text-white" />}
                </motion.button>

                {/* Mini floating chat popover */}
                <AnimatePresence>
                    {isOpen && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.8, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.8, y: 10 }}
                            className="absolute bottom-16 right-0 w-72 rounded-2xl overflow-hidden shadow-2xl border border-white/10 bg-slate-900/95 backdrop-blur-xl"
                            style={{ transformOrigin: 'bottom right' }}>
                            <div className="p-4 border-b border-white/10 bg-gradient-to-r from-cyan-500/10 to-green-500/10">
                                <p className="text-white font-semibold text-sm flex items-center gap-2">
                                    <Sparkles className="w-4 h-4 text-cyan-400" /> Eco Assistant
                                </p>
                                <p className="text-xs text-slate-400 mt-0.5">Go to the Chat page for full experience</p>
                            </div>
                            <div className="p-4">
                                <p className="text-slate-300 text-xs">🌿 Ask me about composting, recycling, or e-waste disposal!</p>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </>
    );
}
