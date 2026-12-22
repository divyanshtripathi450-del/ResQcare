import { Link } from 'react-router-dom';
import { ShieldAlert, Building2, Scale, Ambulance, Clock, Activity } from 'lucide-react';

export default function Home() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      {/* Hero Section */}
      <div className="text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-red-50 text-red-600 text-xs font-semibold px-3 py-1.5 rounded-full mb-5">
          <Ambulance className="w-4 h-4" />
          Real-Time Emergency Healthcare Coordination
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 tracking-tight leading-tight">
          Faster Care When Every Second Counts
        </h1>
        <p className="mt-4 text-lg text-gray-600">
          Live hospital bed availability, side-by-side facility comparison, aur instant emergency SOS dispatch — ek hi platform par.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/sos"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold px-6 py-3.5 rounded-xl shadow-sm transition"
          >
            <ShieldAlert className="w-5 h-5" />
            Send Emergency SOS
          </Link>
          <Link
            to="/hospitals"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-gray-50 text-gray-900 font-semibold px-6 py-3.5 rounded-xl border border-gray-300 transition"
          >
            <Building2 className="w-5 h-5" />
            Browse Hospitals
          </Link>
        </div>
      </div>

      {/* Feature Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16">
        <Link
          to="/sos"
          className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-md transition"
        >
          <div className="w-11 h-11 rounded-lg bg-red-50 text-red-600 flex items-center justify-center mb-4">
            <Clock className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-gray-900">Instant SOS Dispatch</h3>
          <p className="text-sm text-gray-600 mt-1.5">
            GPS location ke saath emergency request bhejo aur nearest ambulance &amp; hospital match pao.
          </p>
        </Link>

        <Link
          to="/hospitals"
          className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-md transition"
        >
          <div className="w-11 h-11 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
            <Activity className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-gray-900">Live Resource Tracking</h3>
          <p className="text-sm text-gray-600 mt-1.5">
            General beds, ICU beds, ventilators, aur oxygen cylinders ki real-time availability check karo.
          </p>
        </Link>

        <Link
          to="/compare"
          className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-md transition"
        >
          <div className="w-11 h-11 rounded-lg bg-gray-100 text-gray-800 flex items-center justify-center mb-4">
            <Scale className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-gray-900">Hospital Comparison</h3>
          <p className="text-sm text-gray-600 mt-1.5">
            2 se 5 hospitals ko side-by-side compare karke best emergency option choose karo.
          </p>
        </Link>
      </div>
    </div>
  );
}