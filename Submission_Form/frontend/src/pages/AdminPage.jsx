import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, Trash2, Truck, ShieldCheck, Download, Search } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function AdminPage() {
    const [stats, setStats] = useState({
        totalUsers: 0,
        totalWaste: 0,
        totalPickups: 0
    });
    const [users, setUsers] = useState([]);
    const [pickups, setPickups] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAdminData = async () => {
            try {
                const [statsRes, usersRes, pickupsRes] = await Promise.all([
                    api.get('/admin/stats'),
                    api.get('/admin/users'),
                    api.get('/admin/pickups')
                ]);

                setStats(statsRes.data);
                setUsers(usersRes.data);
                setPickups(pickupsRes.data);
            } catch (error) {
                toast.error('Failed to load admin data');
                console.error(error);
            } finally {
                setLoading(false);
            }
        };

        fetchAdminData();
    }, []);

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0 }
    };

    if (loading) {
        return (
            <div className="flex h-[80vh] items-center justify-center w-full">
                <div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="w-full flex gap-8 pb-10 flex-col">
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-between items-end mt-4 mb-6"
            >
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-3 text-white tracking-tight">
                        <ShieldCheck className="w-8 h-8 text-cyan-400" /> Admin Intelligence Ops
                    </h1>
                    <p className="text-slate-400 mt-1">Platform overview and management dashboard.</p>
                </div>
                <button className="btn-secondary hidden md:flex items-center gap-2 py-2 px-4 shadow-none">
                    <Download className="w-4 h-4" /> Export Report
                </button>
            </motion.div>

            <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-1 md:grid-cols-3 gap-6"
            >
                <motion.div variants={itemVariants} className="glass-card p-6 flex items-center gap-6 border-l-4 border-l-cyan-500 hover:shadow-[0_0_20px_rgba(6,182,212,0.2)] transition-shadow">
                    <div className="bg-cyan-500/20 p-4 rounded-xl"><Users className="w-8 h-8 text-cyan-400" /></div>
                    <div>
                        <div className="text-slate-400 font-medium mb-1">Total Users</div>
                        <div className="text-3xl font-bold text-white tracking-wide">{stats.totalUsers.toLocaleString()}</div>
                    </div>
                </motion.div>

                <motion.div variants={itemVariants} className="glass-card p-6 flex items-center gap-6 border-l-4 border-l-green-500 hover:shadow-[0_0_20px_rgba(34,197,94,0.2)] transition-shadow">
                    <div className="bg-green-500/20 p-4 rounded-xl"><Trash2 className="w-8 h-8 text-green-400" /></div>
                    <div>
                        <div className="text-slate-400 font-medium mb-1">Waste Records</div>
                        <div className="text-3xl font-bold text-white tracking-wide">{stats.totalWaste.toLocaleString()}</div>
                    </div>
                </motion.div>

                <motion.div variants={itemVariants} className="glass-card p-6 flex items-center gap-6 border-l-4 border-l-blue-500 hover:shadow-[0_0_20px_rgba(59,130,246,0.2)] transition-shadow">
                    <div className="bg-blue-500/20 p-4 rounded-xl"><Truck className="w-8 h-8 text-blue-400" /></div>
                    <div>
                        <div className="text-slate-400 font-medium mb-1">Total Pickups</div>
                        <div className="text-3xl font-bold text-white tracking-wide">{stats.totalPickups.toLocaleString()}</div>
                    </div>
                </motion.div>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-6">
                {/* Users Table */}
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 }}
                    className="glass-card overflow-hidden flex flex-col"
                >
                    <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/5">
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                            <Users className="w-5 h-5 text-cyan-400" /> User Base
                        </h2>
                        <div className="relative">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input type="text" placeholder="Search users" className="bg-slate-900 border border-white/10 rounded-lg pl-9 pr-3 py-1.5 text-sm text-white focus:outline-none focus:border-cyan-500/50" />
                        </div>
                    </div>
                    <div className="overflow-x-auto w-full">
                        <table className="w-full text-left text-sm text-slate-300">
                            <thead className="bg-white/5 text-xs uppercase text-slate-400 border-b border-white/10">
                                <tr>
                                    <th className="px-6 py-4">Name</th>
                                    <th className="px-6 py-4">Role</th>
                                    <th className="px-6 py-4">Points</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {users.map((u) => (
                                    <tr key={u.id} className="hover:bg-white/5 transition-colors">
                                        <td className="px-6 py-4 font-medium text-white">
                                            {u.name}
                                            <div className="text-slate-500 font-normal text-xs mt-1">{u.email}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2 py-1 rounded text-xs font-semibold ${u.role === 'admin' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-800 text-slate-300'}`}>
                                                {u.role}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-green-400 font-mono">{u.points}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </motion.div>

                {/* Pickups Table */}
                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 }}
                    className="glass-card overflow-hidden flex flex-col"
                >
                    <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/5">
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                            <Truck className="w-5 h-5 text-blue-400" /> Pickup Requests
                        </h2>
                        <button className="text-cyan-400 text-sm hover:underline font-medium">View All</button>
                    </div>
                    <div className="overflow-x-auto w-full">
                        <table className="w-full text-left text-sm text-slate-300">
                            <thead className="bg-white/5 text-xs uppercase text-slate-400 border-b border-white/10">
                                <tr>
                                    <th className="px-6 py-4">ID / User</th>
                                    <th className="px-6 py-4">Type</th>
                                    <th className="px-6 py-4">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {pickups.map((p) => (
                                    <tr key={p.id} className="hover:bg-white/5 transition-colors">
                                        <td className="px-6 py-4">
                                            <span className="text-white font-medium">{p.id}</span>
                                            <div className="text-slate-500 text-xs mt-1">{p.user}</div>
                                        </td>
                                        <td className="px-6 py-4">{p.type}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${p.status === 'Completed' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20 animate-pulse'}`}>
                                                {p.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
