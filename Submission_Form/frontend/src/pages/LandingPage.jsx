import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Camera, Recycle, Leaf, Award, Github, Twitter, Linkedin } from 'lucide-react';

export default function LandingPage() {
    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: { staggerChildren: 0.2, delayChildren: 0.1 }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } }
    };

    const features = [
        { icon: <Camera />, title: "AI Classification", desc: "Instantly scan and classify waste using advanced computer vision." },
        { icon: <Leaf />, title: "Compost Guidance", desc: "Get real-time feedback on optimizing organic decomposition." },
        { icon: <Recycle />, title: "Plastic Pickup", desc: "Schedule pickups for recyclables directly from your door." },
        { icon: <Award />, title: "Reward Points", desc: "Earn tokens for doing your part to save the planet." },
    ];

    return (
        <div className="flex flex-col items-center justify-center min-h-[85vh] text-center w-full px-4 overflow-hidden relative">
            <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1, ease: 'easeOut' }}
                className="max-w-4xl mx-auto flex flex-col items-center relative z-10"
            >
                <div className="inline-block px-4 py-2 mb-6 rounded-full glass-card border-green-500/30 text-green-400 font-medium text-sm animate-pulse shadow-[0_0_15px_rgba(34,197,94,0.3)]">
                    Revolutionizing Waste Management 2.0 ✨
                </div>

                <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8">
                    The Smart <span className="text-gradient drop-shadow-[0_0_20px_rgba(34,197,94,0.6)]">Waste Scanner</span>
                </h1>

                <p className="text-lg md:text-xl text-slate-400 mb-12 max-w-2xl font-light">
                    Empowering communities with AI-driven trash sorting strategies.
                    Snap a picture. Discover the solution. Save our sustainable future.
                </p>

                <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                >
                    <Link to="/scan" className="btn-primary text-lg px-8 py-4 flex items-center gap-3">
                        <Camera className="w-6 h-6" /> Start Scanning
                    </Link>
                </motion.div>
            </motion.div>

            <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-24 mb-16 w-full max-w-6xl z-10"
            >
                {features.map((feature, idx) => (
                    <motion.div key={idx} variants={itemVariants} className="glass-card p-8 flex flex-col items-center text-center transform transition-transform hover:-translate-y-2 hover:shadow-[0_15px_30px_-5px_rgba(6,182,212,0.3)] group cursor-pointer">
                        <div className="bg-slate-800 p-4 rounded-2xl mb-6 text-cyan-400 group-hover:scale-110 group-hover:text-green-400 transition-all shadow-[0_0_20px_rgba(6,182,212,0.2)]">
                            {feature.icon}
                        </div>
                        <h3 className="text-xl font-bold text-white mb-3">{feature.title}</h3>
                        <p className="text-slate-400 text-sm">{feature.desc}</p>
                    </motion.div>
                ))}
            </motion.div>

            {/* Footer */}
            <footer className="w-full mt-auto py-8 glass-card border-x-0 border-b-0 border-t-white/10 flex flex-col md:flex-row justify-between items-center px-10 text-slate-400 z-10 w-[200vw] sm:w-[150vw] md:w-[110vw] flex-wrap justify-center relative translate-y-6">
                <div className="flex gap-4">
                    <a href="#" className="hover:text-cyan-400 transition-colors"><Twitter className="w-5 h-5" /></a>
                    <a href="#" className="hover:text-cyan-400 transition-colors"><Github className="w-5 h-5" /></a>
                    <a href="#" className="hover:text-cyan-400 transition-colors"><Linkedin className="w-5 h-5" /></a>
                </div>
                <p className="mt-4 md:mt-0 text-sm">© {new Date().getFullYear()} Eco System Intelligence Platform. Secure and Eco-Friendly.</p>
            </footer>
        </div>
    );
}
