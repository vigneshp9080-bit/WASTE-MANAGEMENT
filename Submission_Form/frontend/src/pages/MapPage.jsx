import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Navigation, Search, Loader2, Store, Leaf, Recycle, RefreshCw } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const CATEGORY_META = {
    fertilizer_shop: { label: 'Fertilizer Shop', color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', icon: Store },
    compost_center: { label: 'Compost Center', color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/30', icon: Leaf },
    recycling_center: { label: 'Recycling Center', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30', icon: Recycle },
    nursery: { label: 'Plant Nursery', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', icon: Leaf },
    organic_store: { label: 'Organic Store', color: 'text-lime-400', bg: 'bg-lime-500/10', border: 'border-lime-500/30', icon: Store },
};

const DEFAULT_CATEGORY = { label: 'Eco Place', color: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/30', icon: MapPin };

function PlaceCard({ place, index }) {
    const meta = CATEGORY_META[place.category] || DEFAULT_CATEGORY;
    const Icon = meta.icon;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className={`glass-card p-5 flex flex-col gap-3 border ${meta.border} hover:scale-[1.01] transition-transform duration-200`}>
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${meta.bg} border ${meta.border}`}>
                        <Icon className={`w-5 h-5 ${meta.color}`} />
                    </div>
                    <div className="min-w-0">
                        <p className="font-semibold text-white truncate text-sm leading-tight">{place.name}</p>
                        <span className={`text-xs font-medium ${meta.color} ${meta.bg} border ${meta.border} px-2 py-0.5 rounded-full mt-1 inline-block`}>
                            {meta.label}
                        </span>
                    </div>
                </div>
                <div className="flex-shrink-0 text-right">
                    <p className="text-lg font-bold text-white">{place.distance_km}</p>
                    <p className="text-xs text-slate-400">km away</p>
                </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">{place.address || place.full_name}</p>
            <a
                href={`https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lon}&zoom=16`}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center justify-center gap-2 text-xs font-medium ${meta.color} ${meta.bg} border ${meta.border} rounded-lg px-3 py-2 hover:opacity-80 transition-opacity`}>
                <MapPin className="w-3.5 h-3.5" />
                View on Map
            </a>
        </motion.div>
    );
}

export default function MapPage() {
    const [places, setPlaces] = useState([]);
    const [loading, setLoading] = useState(false);
    const [locating, setLocating] = useState(false);
    const [coords, setCoords] = useState(null);
    const [radius, setRadius] = useState(10);
    const [filter, setFilter] = useState('all');
    const [mapUrl, setMapUrl] = useState('');

    const fetchNearby = useCallback(async (lat, lon, r = radius) => {
        setLoading(true);
        try {
            const res = await api.get(`/api/map/nearby?lat=${lat}&lon=${lon}&radius=${r}`);
            setPlaces(res.data.places || []);
            // Build OpenStreetMap embed URL
            setMapUrl(
                `https://www.openstreetmap.org/export/embed.html?bbox=${lon - 0.08},${lat - 0.08},${lon + 0.08},${lat + 0.08}&layer=mapnik&marker=${lat},${lon}`
            );
            if (res.data.places?.length === 0) toast('No places found nearby. Try increasing the radius.', { icon: '🗺' });
        } catch (err) {
            toast.error('Failed to fetch nearby places');
        } finally {
            setLoading(false);
        }
    }, [radius]);

    const getLocation = () => {
        if (!navigator.geolocation) {
            toast.error('Geolocation not supported by your browser');
            return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            pos => {
                const { latitude: lat, longitude: lon } = pos.coords;
                setCoords({ lat, lon });
                setLocating(false);
                fetchNearby(lat, lon);
                toast.success('Location found!');
            },
            () => {
                setLocating(false);
                toast.error('Location access denied. Please allow location in your browser.');
            }
        );
    };

    const filtered = filter === 'all' ? places : places.filter(p => p.category === filter);
    const categories = [...new Set(places.map(p => p.category))];

    return (
        <div className="w-full flex flex-col gap-6 pb-10">
            {/* Header */}
            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
                <h1 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
                    <MapPin className="w-8 h-8 text-cyan-400 drop-shadow-[0_0_10px_rgba(6,182,212,0.7)]" />
                    Eco Places Nearby
                </h1>
                <p className="text-slate-400 mt-1">Find fertilizer shops, compost centres & recycling points near you</p>
            </motion.div>

            {/* Controls */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                className="glass-card p-6 flex flex-wrap gap-4 items-end">
                <div className="flex flex-col gap-1.5 flex-1 min-w-[140px]">
                    <label className="text-xs text-slate-400 font-medium">Search Radius</label>
                    <select
                        id="radius-select"
                        value={radius}
                        onChange={e => setRadius(Number(e.target.value))}
                        className="bg-white/5 border border-white/10 text-white rounded-xl px-3 py-2.5 outline-none focus:border-cyan-500/50 text-sm">
                        {[5, 10, 20, 30, 50].map(r => (
                            <option key={r} value={r} className="bg-slate-900">{r} km</option>
                        ))}
                    </select>
                </div>

                <button
                    id="locate-btn"
                    onClick={getLocation}
                    disabled={locating || loading}
                    className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 disabled:bg-white/10 disabled:cursor-not-allowed text-white font-semibold px-5 py-2.5 rounded-xl transition-all duration-200 text-sm">
                    {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
                    {locating ? 'Locating…' : 'Use My Location'}
                </button>

                {coords && (
                    <button
                        id="refresh-btn"
                        onClick={() => fetchNearby(coords.lat, coords.lon)}
                        disabled={loading}
                        className="flex items-center gap-2 border border-white/10 hover:border-cyan-500/40 text-slate-300 hover:text-white px-4 py-2.5 rounded-xl transition-all duration-200 text-sm">
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        Refresh
                    </button>
                )}
            </motion.div>

            {/* Map Embed */}
            {mapUrl && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card overflow-hidden rounded-2xl">
                    <div className="p-4 border-b border-white/10 flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-cyan-400" />
                        <span className="text-sm font-medium text-white">Your Area</span>
                        {coords && <span className="text-xs text-slate-400 ml-2">{coords.lat.toFixed(4)}, {coords.lon.toFixed(4)}</span>}
                    </div>
                    <iframe
                        title="OpenStreetMap"
                        src={mapUrl}
                        className="w-full"
                        style={{ height: '320px', border: 'none' }}
                        loading="lazy"
                    />
                </motion.div>
            )}

            {/* Filter Tabs */}
            {places.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                    <button
                        onClick={() => setFilter('all')}
                        className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${filter === 'all' ? 'bg-cyan-500 text-white' : 'bg-white/5 text-slate-400 hover:text-white border border-white/10'}`}>
                        All ({places.length})
                    </button>
                    {categories.map(cat => {
                        const m = CATEGORY_META[cat] || DEFAULT_CATEGORY;
                        return (
                            <button key={cat}
                                onClick={() => setFilter(cat)}
                                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${filter === cat ? `${m.bg} ${m.color} border ${m.border}` : 'bg-white/5 text-slate-400 hover:text-white border border-white/10'}`}>
                                {m.label} ({places.filter(p => p.category === cat).length})
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Loading State */}
            {loading && (
                <div className="flex flex-col items-center justify-center gap-4 py-16">
                    <Loader2 className="w-10 h-10 text-cyan-400 animate-spin" />
                    <p className="text-slate-400">Searching eco places nearby…</p>
                </div>
            )}

            {/* Empty State */}
            {!loading && !coords && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="glass-card p-12 flex flex-col items-center gap-4 text-center">
                    <div className="w-20 h-20 rounded-full bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
                        <Navigation className="w-10 h-10 text-cyan-400" />
                    </div>
                    <h2 className="text-xl font-bold text-white">Share Your Location</h2>
                    <p className="text-slate-400 max-w-sm">Click "Use My Location" to find fertilizer shops, compost centres, and recycling points near you using OpenStreetMap.</p>
                </motion.div>
            )}

            {/* Results Grid */}
            {!loading && filtered.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filtered.map((place, i) => (
                        <PlaceCard key={place.osm_id || i} place={place} index={i} />
                    ))}
                </div>
            )}

            {!loading && coords && filtered.length === 0 && !loading && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="glass-card p-10 text-center">
                    <Search className="w-10 h-10 text-slate-500 mx-auto mb-3" />
                    <p className="text-slate-400">No places found for this filter. Try "All" or increase the radius.</p>
                </motion.div>
            )}
        </div>
    );
}
