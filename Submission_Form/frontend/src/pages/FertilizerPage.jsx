import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Leaf, Plus, ShoppingCart, Phone, MapPin, Package, Tag, User, CheckCircle, X, Loader2, TrendingUp } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

// ─── Sell Modal ────────────────────────────────────────────────────────────────
function SellModal({ onClose, onSuccess }) {
    const [form, setForm] = useState({ quantity_kg: '', price_per_kg: '', location: '', contact: '', description: '' });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.quantity_kg || !form.price_per_kg || !form.location || !form.contact) {
            toast.error('Please fill all required fields');
            return;
        }
        setLoading(true);
        try {
            const res = await api.post('/api/fertilizer/sell', {
                quantity_kg: parseFloat(form.quantity_kg),
                price_per_kg: parseFloat(form.price_per_kg),
                location: form.location,
                contact: form.contact,
                description: form.description,
            });
            toast.success(`Listing created! Total: ₹${res.data.total_price}`);
            onSuccess();
            onClose();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to create listing');
        } finally {
            setLoading(false);
        }
    };

    const totalPrice = form.quantity_kg && form.price_per_kg
        ? (parseFloat(form.quantity_kg) * parseFloat(form.price_per_kg)).toFixed(2)
        : null;

    return (
        <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={e => e.target === e.currentTarget && onClose()}>
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                className="glass-card w-full max-w-lg p-8 relative">
                <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors">
                    <X className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-green-500/20 border border-green-500/30 flex items-center justify-center">
                        <Leaf className="w-5 h-5 text-green-400" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white">List Compost for Sale</h2>
                        <p className="text-sm text-slate-400">Sell your organic compost & earn points</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs text-slate-400 font-medium block mb-1.5">Quantity (kg) *</label>
                            <input id="qty-input" type="number" min="0.1" step="0.1" placeholder="e.g. 5"
                                value={form.quantity_kg} onChange={e => setForm(f => ({ ...f, quantity_kg: e.target.value }))}
                                className="w-full bg-white/5 border border-white/10 focus:border-green-500/50 rounded-xl px-3 py-2.5 text-white text-sm outline-none transition-colors" />
                        </div>
                        <div>
                            <label className="text-xs text-slate-400 font-medium block mb-1.5">Price per kg (₹) *</label>
                            <input id="price-input" type="number" min="1" step="0.5" placeholder="e.g. 40"
                                value={form.price_per_kg} onChange={e => setForm(f => ({ ...f, price_per_kg: e.target.value }))}
                                className="w-full bg-white/5 border border-white/10 focus:border-green-500/50 rounded-xl px-3 py-2.5 text-white text-sm outline-none transition-colors" />
                        </div>
                    </div>

                    {totalPrice && (
                        <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-2.5">
                            <TrendingUp className="w-4 h-4 text-green-400" />
                            <span className="text-green-400 font-medium text-sm">Total Value: ₹{totalPrice}</span>
                            <span className="text-slate-400 text-xs ml-auto">+30 pts on sale</span>
                        </div>
                    )}

                    <div>
                        <label className="text-xs text-slate-400 font-medium block mb-1.5">Location *</label>
                        <input id="location-input" type="text" placeholder="e.g. Koramangala, Bengaluru"
                            value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                            className="w-full bg-white/5 border border-white/10 focus:border-green-500/50 rounded-xl px-3 py-2.5 text-white text-sm outline-none transition-colors" />
                    </div>

                    <div>
                        <label className="text-xs text-slate-400 font-medium block mb-1.5">Contact Number *</label>
                        <input id="contact-input" type="text" placeholder="e.g. +91 9876543210"
                            value={form.contact} onChange={e => setForm(f => ({ ...f, contact: e.target.value }))}
                            className="w-full bg-white/5 border border-white/10 focus:border-green-500/50 rounded-xl px-3 py-2.5 text-white text-sm outline-none transition-colors" />
                    </div>

                    <div>
                        <label className="text-xs text-slate-400 font-medium block mb-1.5">Description (optional)</label>
                        <textarea id="desc-input" rows={2} placeholder="e.g. Kitchen waste compost, rich in nitrogen…"
                            value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                            className="w-full bg-white/5 border border-white/10 focus:border-green-500/50 rounded-xl px-3 py-2.5 text-white text-sm outline-none transition-colors resize-none" />
                    </div>

                    <button type="submit" disabled={loading}
                        className="w-full flex items-center justify-center gap-2 bg-green-500 hover:bg-green-400 disabled:bg-white/10 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-all duration-200">
                        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
                        {loading ? 'Creating…' : 'Create Listing'}
                    </button>
                </form>
            </motion.div>
        </motion.div>
    );
}

// ─── Listing Card ──────────────────────────────────────────────────────────────
function ListingCard({ listing, onBuy, currentUser }) {
    const [buying, setBuying] = useState(false);
    const isMine = currentUser?.id === listing.seller_id;

    const handleBuy = async () => {
        setBuying(true);
        try {
            await onBuy(listing.id);
        } finally {
            setBuying(false);
        }
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className={`glass-card p-6 flex flex-col gap-4 group hover:border-green-500/30 transition-all duration-300 ${listing.status === 'sold' ? 'opacity-60' : ''}`}>

            {/* Header */}
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-green-500/20 border border-green-500/30 flex items-center justify-center">
                        <Leaf className="w-5 h-5 text-green-400" />
                    </div>
                    <div>
                        <p className="font-bold text-white">Organic Compost</p>
                        <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                            <User className="w-3 h-3" /> {listing.seller_name}
                        </p>
                    </div>
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-semibold ${listing.status === 'available'
                        ? 'bg-green-500/10 text-green-400 border border-green-500/30'
                        : 'bg-slate-500/20 text-slate-400 border border-slate-500/30'
                    }`}>
                    {listing.status === 'available' ? '✓ Available' : '✗ Sold'}
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3">
                <div className="bg-white/5 rounded-xl p-3">
                    <div className="flex items-center gap-1.5 text-slate-400 text-xs mb-1">
                        <Package className="w-3.5 h-3.5" /> Quantity
                    </div>
                    <p className="font-bold text-white text-lg">{listing.quantity_kg} <span className="text-sm font-normal text-slate-400">kg</span></p>
                </div>
                <div className="bg-white/5 rounded-xl p-3">
                    <div className="flex items-center gap-1.5 text-slate-400 text-xs mb-1">
                        <Tag className="w-3.5 h-3.5" /> Price
                    </div>
                    <p className="font-bold text-green-400 text-lg">₹{listing.price_per_kg}/kg</p>
                </div>
            </div>

            {/* Total */}
            <div className="flex items-center justify-between bg-green-500/5 border border-green-500/20 rounded-xl px-4 py-2">
                <span className="text-slate-400 text-sm">Total Value</span>
                <span className="font-bold text-white text-lg">₹{listing.total_price}</span>
            </div>

            {/* Details */}
            <div className="space-y-1.5 text-sm text-slate-400">
                <p className="flex items-center gap-2 truncate">
                    <MapPin className="w-4 h-4 flex-shrink-0 text-slate-500" /> {listing.location}
                </p>
                {listing.status === 'sold' && (
                    <p className="flex items-center gap-2">
                        <Phone className="w-4 h-4 flex-shrink-0 text-slate-500" /> {listing.contact}
                    </p>
                )}
            </div>

            {listing.description && (
                <p className="text-xs text-slate-500 italic line-clamp-2">{listing.description}</p>
            )}

            {/* CTA */}
            {listing.status === 'available' && !isMine && (
                <button
                    id={`buy-btn-${listing.id}`}
                    onClick={handleBuy}
                    disabled={buying}
                    className="w-full flex items-center justify-center gap-2 bg-green-500 hover:bg-green-400 disabled:bg-white/10 disabled:cursor-not-allowed text-white font-semibold py-2.5 rounded-xl transition-all duration-200 text-sm group-hover:shadow-[0_0_20px_rgba(34,197,94,0.3)]">
                    {buying ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShoppingCart className="w-4 h-4" />}
                    {buying ? 'Processing…' : 'Buy Now'}
                </button>
            )}
            {listing.status === 'available' && isMine && (
                <div className="w-full text-center text-xs text-slate-500 py-2 border border-white/5 rounded-xl">
                    Your listing
                </div>
            )}
            {listing.status === 'sold' && (
                <div className="w-full flex items-center justify-center gap-2 text-sm text-slate-400 py-2.5 border border-white/5 rounded-xl">
                    <CheckCircle className="w-4 h-4 text-green-500" /> Sold
                </div>
            )}
        </motion.div>
    );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function FertilizerPage() {
    const { user } = useAuth();
    const [listings, setListings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showSellModal, setShowSellModal] = useState(false);
    const [statusFilter, setStatusFilter] = useState('available');

    const fetchListings = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get(`/api/fertilizer/market?status=${statusFilter}`);
            setListings(res.data.listings || []);
        } catch {
            toast.error('Failed to load marketplace');
        } finally {
            setLoading(false);
        }
    }, [statusFilter]);

    useEffect(() => { fetchListings(); }, [fetchListings]);

    const handleBuy = async (listingId) => {
        try {
            const res = await api.post(`/api/fertilizer/buy/${listingId}`);
            toast.success(`🌱 Purchase successful! Contact: ${res.data.seller_contact}`);
            fetchListings();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Purchase failed');
        }
    };

    return (
        <div className="w-full flex flex-col gap-6 pb-10">
            {/* Header */}
            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
                className="flex items-start justify-between mt-4 flex-wrap gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
                        <Leaf className="w-8 h-8 text-green-400 drop-shadow-[0_0_10px_rgba(34,197,94,0.7)]" />
                        Fertilizer Marketplace
                    </h1>
                    <p className="text-slate-400 mt-1">Buy & sell organic compost. Sellers earn +30 points on every sale 🌱</p>
                </div>
                <button
                    id="sell-compost-btn"
                    onClick={() => setShowSellModal(true)}
                    className="flex items-center gap-2 bg-green-500 hover:bg-green-400 text-white font-semibold px-5 py-2.5 rounded-xl transition-all duration-200 shadow-[0_0_20px_rgba(34,197,94,0.3)]">
                    <Plus className="w-5 h-5" />
                    Sell Your Compost
                </button>
            </motion.div>

            {/* Stats Banner */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
                className="grid grid-cols-3 gap-4">
                {[
                    { label: 'Total Listed', value: listings.length, icon: Package, color: 'text-cyan-400' },
                    { label: 'Available', value: listings.filter(l => l.status === 'available').length, icon: Leaf, color: 'text-green-400' },
                    { label: 'Sold', value: listings.filter(l => l.status === 'sold').length, icon: CheckCircle, color: 'text-yellow-400' },
                ].map(({ label, value, icon: Icon, color }) => (
                    <div key={label} className="glass-card p-4 flex items-center gap-3">
                        <Icon className={`w-6 h-6 ${color}`} />
                        <div>
                            <p className="text-2xl font-bold text-white">{value}</p>
                            <p className="text-xs text-slate-400">{label}</p>
                        </div>
                    </div>
                ))}
            </motion.div>

            {/* Filter */}
            <div className="flex gap-2">
                {[['available', 'Available'], ['sold', 'Sold'], ['all', 'All Listings']].map(([val, label]) => (
                    <button key={val}
                        onClick={() => setStatusFilter(val)}
                        className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${statusFilter === val
                                ? 'bg-green-500 text-white'
                                : 'bg-white/5 text-slate-400 hover:text-white border border-white/10'
                            }`}>
                        {label}
                    </button>
                ))}
            </div>

            {/* Listings */}
            {loading ? (
                <div className="flex items-center justify-center py-20">
                    <Loader2 className="w-10 h-10 text-green-400 animate-spin" />
                </div>
            ) : listings.length === 0 ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="glass-card p-16 flex flex-col items-center gap-4 text-center">
                    <div className="w-20 h-20 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                        <Leaf className="w-10 h-10 text-green-400" />
                    </div>
                    <h2 className="text-xl font-bold text-white">No Listings Yet</h2>
                    <p className="text-slate-400 max-w-sm">Be the first to list your organic compost! Help others grow while earning reward points.</p>
                    <button onClick={() => setShowSellModal(true)}
                        className="flex items-center gap-2 bg-green-500 hover:bg-green-400 text-white font-semibold px-6 py-2.5 rounded-xl transition-all">
                        <Plus className="w-5 h-5" /> List Your Compost
                    </button>
                </motion.div>
            ) : (
                <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    <AnimatePresence>
                        {listings.map(listing => (
                            <ListingCard
                                key={listing.id}
                                listing={listing}
                                onBuy={handleBuy}
                                currentUser={user}
                            />
                        ))}
                    </AnimatePresence>
                </motion.div>
            )}

            {/* Sell Modal */}
            <AnimatePresence>
                {showSellModal && (
                    <SellModal
                        onClose={() => setShowSellModal(false)}
                        onSuccess={fetchListings}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
