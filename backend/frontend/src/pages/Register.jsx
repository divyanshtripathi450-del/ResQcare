import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, Loader2, Building2, User } from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const [role, setRole] = useState('patient'); // 'patient' or 'hospital'

  // Common fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // Hospital-only fields
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [totalBeds, setTotalBeds] = useState('50');
  const [availableBeds, setAvailableBeds] = useState('20');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint =
        role === 'hospital' ? '/hospitals/register' : '/users/register';

      const payload =
        role === 'hospital'
          ? {
              hospitalName: name,
              email,
              phone,
              password,
              address: address.trim(),
              city: city.trim() || 'Greater Noida',
              totalBeds: Number(totalBeds),
              availableBeds: Number(availableBeds),
            }
          : {
              name,
              email,
              phone,
              password,
            };

      const res = await API.post(endpoint, payload);
      const token = res.data?.token;
      const user = res.data?.user || res.data?.hospital;

      if (token) {
        login(
          user || { name, email, role },
          token
        );
        toast.success(
          role === 'hospital'
            ? 'Hospital account ban gaya aur login ho gaye!'
            : 'Account ban gaya aur login ho gaye!'
        );
        navigate(role === 'hospital' ? '/hospital-dashboard' : '/hospitals');
      } else {
        toast.success('Account ban gaya! Ab login karo.');
        navigate('/login');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration fail ho gaya');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl p-8 shadow-sm">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-50 text-red-600 mb-3">
            <UserPlus className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Create Account</h1>
          <p className="text-sm text-gray-600 mt-1">ResQcare par naya account banao</p>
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
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {role === 'hospital' ? 'Hospital Name' : 'Full Name'}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                role === 'hospital' ? 'Apollo Care Hospital' : 'Divyansh Tripathi'
              }
              className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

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
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
              className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          {role === 'hospital' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Address
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Knowledge Park II, Near Pari Chowk"
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Greater Noida"
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Total Beds
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={totalBeds}
                    onChange={(e) => setTotalBeds(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Available Beds
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={availableBeds}
                    onChange={(e) => setAvailableBeds(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>
            </>
          )}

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
            {role === 'hospital' ? 'Register Hospital' : 'Register'}
          </button>
        </form>

        <p className="text-sm text-center text-gray-600 mt-6">
          Pehle se account hai?{' '}
          <Link to="/login" className="text-red-600 font-medium hover:underline">
            Login karo
          </Link>
        </p>
      </div>
    </div>
  );
}