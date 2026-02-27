import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        // Check local storage for token on mount
        const checkAuth = async () => {
            const token = localStorage.getItem('token');
            if (token) {
                try {
                    // If there's an endpoint to get current user, use it here, e.g. /users/me
                    // Mocking it up if the API doesn't exist yet, but assuming it exists
                    const response = await api.get('/users/me');
                    setUser(response.data);
                } catch (error) {
                    console.error('Auth verification failed', error);
                    localStorage.removeItem('token');
                    setUser(null);
                }
            }
            setLoading(false);
        };
        checkAuth();
    }, []);

    const login = async (email, password) => {
        try {
            // Send token request to API. Assuming form data or JSON as required by backend (FastAPI uses form-data for OAuth2PasswordRequestForm usually)
            // I'll send JSON first, and if FastAPI backend needs Form data, it can be adjusted.
            const form = new FormData();
            form.append('username', email); // Username is typically used for email in OAuth2PasswordRequestForm
            form.append('password', password);

            const response = await api.post('/token', form);
            const token = response.data.access_token;

            localStorage.setItem('token', token);

            // Then fetch user info
            const userRes = await api.get('/users/me');
            setUser(userRes.data);

            return true;
        } catch (error) {
            console.error('Login error', error);
            throw error;
        }
    };

    const register = async (name, email, password, role) => {
        try {
            await api.post('/users/register', { name, email, password, role });
            return true;
        } catch (error) {
            console.error('Register error', error);
            throw error;
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        setUser(null);
        navigate('/');
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
