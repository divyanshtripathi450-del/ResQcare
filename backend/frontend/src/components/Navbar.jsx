import { Link, useNavigate } from 'react-router-dom';
import { Ambulance, Building2, LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 text-red-600 font-bold text-xl">
          <Ambulance className="w-7 h-7" />
          <span>ResQcare</span>
        </Link>

        {/* Nav Links */}
        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-700">
          <Link to="/hospitals" className="hover:text-red-600 flex items-center gap-1.5">
            <Building2 className="w-4 h-4" />
            Hospitals
          </Link>
          <Link to="/compare" className="hover:text-red-600">
            Compare
          </Link>
          <Link
            to="/sos"
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex items-center gap-1.5 transition"
          >
            <ShieldAlert className="w-4 h-4" />
            SOS
          </Link>
        </div>

        {/* Auth Section */}
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="text-sm text-gray-600 hidden sm:inline">
                Hi, <strong className="text-gray-900">{user.name || user.email}</strong>
              </span>
              <button
                onClick={handleLogout}
                className="text-sm text-gray-700 hover:text-red-600 flex items-center gap-1 border border-gray-300 px-3 py-1.5 rounded-lg"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-medium text-gray-700 hover:text-red-600 px-3 py-1.5"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="text-sm font-medium bg-gray-900 hover:bg-gray-800 text-white px-4 py-1.5 rounded-lg transition"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}