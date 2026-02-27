import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Award, Target, Leaf, Trash2, Wind, Clock } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function DashboardPage() {
    const [stats, setStats] = useState({
        points: 0,
        totalScans: 0,
        organicCount: 0,
        plasticCount: 0,
        co2Saved: 0,
        recentActivity: []
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                // Attempt to fetch real API, fallback to some default if fails for testing UX
                const response = await api.get('/dashboard/stats');
                setStats(response.data);
            } catch (error) {
                console.error('Failed to load dashboard data', error);
                toast.error('Failed to load dashboard data');
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, []);

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: { staggerChildren: 0.1 }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } }
    };

    if (loading) {
        return (
            <div className="flex h-[80vh] items-center justify-center w-full">
                <div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="w-full flex flex-col gap-8 pb-10">
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-between items-end mt-4 mb-4"
            >
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">Environmental Impact</h1>
                    <p className="text-slate-400 mt-1">Track your contribution to a greener planet.</p>
                </div>
            </motion.div>

            {/* Main Stats Grid */}
            <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
            >
                {/* Big Points Card */}
                <motion.div variants={itemVariants} className="md:col-span-2 glass-card p-8 bg-gradient-to-br from-white/5 to-cyan-500/10 border-cyan-500/20 relative overflow-hidden group">
                    <div className="absolute top-[-20%] right-[-10%] w-40 h-40 bg-cyan-500/20 blur-[50px] rounded-full group-hover:bg-cyan-400/30 transition-all duration-500"></div>
                    <div className="flex justify-between items-start h-full flex-col">
                        <div className="flex items-center gap-3 text-cyan-400 mb-6">
                            <Award className="w-8 h-8 drop-shadow-[0_0_10px_rgba(6,182,212,0.8)]" />
                            <span className="text-xl font-bold tracking-wider uppercase">Reward Points</span>
                        </div>
                        <div className="text-6xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400 drop-shadow-lg mb-2">
                            {stats.points.toLocaleString()}
                        </div>
                        <p className="text-slate-300 font-medium">Keep classifying waste to earn more rewards!</p>
                    </div>
                </motion.div>

                <motion.div variants={itemVariants} className="glass-card p-6 flex flex-col justify-center">
                    <div className="text-slate-400 mb-2 flex items-center gap-2"><Target className="w-5 h-5" /> Total Scans</div>
                    <div className="text-4xl font-bold text-white">{stats.totalScans}</div>
                </motion.div>

                <motion.div variants={itemVariants} className="glass-card p-6 flex flex-col justify-center">
                    <div className="text-green-400 mb-2 flex items-center gap-2 drop-shadow-[0_0_8px_rgba(74,222,128,0.5)]"><Wind className="w-5 h-5" /> CO2 Saved</div>
                    <div className="text-4xl font-bold text-white">{stats.co2Saved} <span className="text-xl text-slate-400">kg</span></div>
                </motion.div>

                <motion.div variants={itemVariants} className="glass-card p-6 flex flex-col justify-center border-l-4 border-l-green-500">
                    <div className="text-slate-400 mb-2 flex items-center gap-2"><Leaf className="w-5 h-5 text-green-500" /> Organic Waste</div>
                    <div className="text-3xl font-bold text-white">{stats.organicCount} items</div>
                </motion.div>

                <motion.div variants={itemVariants} className="glass-card p-6 flex flex-col justify-center border-l-4 border-l-blue-500">
                    <div className="text-slate-400 mb-2 flex items-center gap-2"><Trash2 className="w-5 h-5 text-blue-500" /> Recyclable Plastics</div>
                    <div className="text-3xl font-bold text-white">{stats.plasticCount} items</div>
                </motion.div>
            </motion.div>

            {/* Recent Activity List */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="glass-card p-8 mt-4"
            >
                <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4">
                    <Clock className="w-6 h-6 text-cyan-400" />
                    <h2 className="text-2xl font-bold text-white">Recent Activity</h2>
                </div>

                <div className="space-y-4">
                    {stats.recentActivity.length > 0 ? (
                        stats.recentActivity.map((activity, index) => (
                            <motion.div
                                key={activity.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.5 + (index * 0.1) }}
                                className="flex items-center justify-between p-4 rounded-xl bg-white/5 hover:bg-white/10 transition-colors border border-transparent hover:border-white/5"
                            >
                                <div className="flex flex-col">
                                    <span className="font-semibold text-white text-lg">{activity.type}</span>
                                    <span className="text-sm text-slate-400">{activity.date}</span>
                                </div>
                                <div className="px-4 py-2 rounded-lg bg-green-500/20 text-green-400 font-medium text-sm border border-green-500/20">
                                    {activity.status}
                                </div>
                            </motion.div>
                        ))
                    ) : (
                        <p className="text-slate-400 italic">No recent activities found.</p>
                    )}
                </div>
            </motion.div>
        </div>
    );
}
