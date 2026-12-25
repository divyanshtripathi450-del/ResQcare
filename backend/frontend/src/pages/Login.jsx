import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, Loader2, Building2, User } from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [role, setRole] = useState('patient'); // 'patient' or 'hospital'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint =
        role === 'hospital' ? '/hospitals/login' : '/users/login';

      const res = await API.post(endpoint, { email, password });
      const token = res.data?.token;
      const user = res.data?.user || res.data?.hospital;

      if (!token) {
        toast.error('Token nahi mila, backend response check karo');
        return;
      }

      login(user || { email, role }, token);
      toast.success('Login successful!');
      navigate(role === 'hospital' ? '/hospital-dashboard' : '/hospitals');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login fail ho gaya');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl p-8 shadow-sm">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-50 text-red-600 mb-3">
            <LogIn className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome back</h1>
          <p className="text-sm text-gray-600 mt-1">Apne ResQcare account mein login karo</p>
        </div>

        {/* Role Toggle */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-lg mb-5">
          <button
            type="button"
            onClick={() => setRole('patient')}
            className={`flex items-center justify-center gap-1.5 py-2 text-sm font-medium rounded-md transition ${
              role === 'patient'
                ? 'bg-white text-red-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <User className="w-4 h-4" />
            Patient
          </button>
          <button
            type="button"
            onClick={() => setRole('hospital')}
            className={`flex items-center justify-center gap-1.5 py-2 text-sm font-medium rounded-md transition ${
              role === 'hospital'
                ? 'bg-white text-red-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Building2 className="w-4 h-4" />
            Hospital
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={
                role === 'hospital' ? 'admin@hospital.com' : 'you@example.com'
              }
              className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white font-medium py-2.5 rounded-lg transition inline-flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {role === 'hospital' ? 'Login as Hospital' : 'Login'}
          </button>
        </form>

        <p className="text-sm text-center text-gray-600 mt-6">
          Account nahi hai?{' '}
          <Link to="/register" className="text-red-600 font-medium hover:underline">
            Register karo
          </Link>
        </p>
      </div>
    </div>
  );
}