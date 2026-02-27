import { Link, useLocation } from 'react-router-dom';
import { Leaf, LogOut, BarChart3, Camera, MessageSquare, MapPin, ShoppingBag, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NavLink = ({ to, icon: Icon, label }) => {
    const { pathname } = useLocation();
    const active = pathname === to;
    return (
        <Link to={to}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium text-sm transition-all duration-200
                ${active
                    ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
            <Icon className="w-4 h-4 flex-shrink-0" />
            <span className="hidden md:inline">{label}</span>
        </Link>
    );
};

export default function Navbar() {
    const { user, logout } = useAuth();

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 glass-card mx-4 mt-4 px-4 py-3 flex items-center justify-between border-b-0">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 group flex-shrink-0">
                <div className="bg-gradient-to-tr from-green-500 to-cyan-500 p-2 rounded-xl group-hover:shadow-[0_0_15px_rgba(34,197,94,0.5)] transition-shadow">
                    <Leaf className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold text-gradient tracking-tight hidden sm:block">Eco System</span>
            </Link>

            {/* Nav links */}
            <div className="flex items-center gap-1">
                {user ? (
                    <>
                        <NavLink to="/dashboard" icon={BarChart3} label="Eco Waste" />
                        <NavLink to="/scan" icon={Camera} label="Scan" />
                        <NavLink to="/chat" icon={MessageSquare} label="AI Chat" />
                        <NavLink to="/map" icon={MapPin} label="Map" />
                        <NavLink to="/fertilizer" icon={ShoppingBag} label="Market" />
                        {user.role === 'admin' && (
                            <NavLink to="/admin" icon={ShieldCheck} label="Admin" />
                        )}
                        <button
                            id="logout-btn"
                            onClick={logout}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-400 hover:text-red-400 hover:bg-red-500/5 transition-all duration-200 ml-1">
                            <LogOut className="w-4 h-4" />
                            <span className="hidden md:inline">Logout</span>
                        </button>
                    </>
                ) : (
                    <>
                        <Link to="/login"
                            className="text-slate-300 hover:text-white transition-colors font-medium text-sm px-3 py-1.5 rounded-lg hover:bg-white/5">
                            Log in
                        </Link>
                        <Link to="/register"
                            className="btn-primary py-2 px-4 shadow-none text-sm">
                            Sign up
                        </Link>
                    </>
                )}
            </div>
        </nav>
    );
}
