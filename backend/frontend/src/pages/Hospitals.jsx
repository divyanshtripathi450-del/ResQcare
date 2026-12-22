import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bed, Activity, Wind, Droplets, MapPin, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../services/api';

export default function Hospitals() {
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHospitals = async () => {
      try {
        const res = await API.get('/hospitals');
        const list = Array.isArray(res.data)
          ? res.data
          : res.data.hospitals || res.data.data || [];
        setHospitals(list);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Hospitals load nahi ho paaye');
      } finally {
        setLoading(false);
      }
    };

    fetchHospitals();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Hospitals Directory</h1>
          <p className="text-gray-600 mt-1">
            Live bed &amp; emergency resource availability
          </p>
        </div>
        <Link
          to="/compare"
          className="inline-flex items-center justify-center bg-gray-900 hover:bg-gray-800 text-white text-sm font-medium px-4 py-2.5 rounded-lg transition"
        >
          Compare Hospitals
        </Link>
      </div>

      {hospitals.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center text-gray-500">
          Koi hospital nahi mila. Check karo backend server chal raha hai ya nahi.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {hospitals.map((hospital) => (
            <div
              key={hospital._id}
              className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  {hospital.hospitalName || hospital.name || 'Unnamed Hospital'}
                </h2>
                {(hospital.address || hospital.city) && (
                  <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span>{hospital.address || hospital.city}</span>
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3 mt-5 text-sm">
                  <div className="bg-gray-50 rounded-lg p-3 flex items-center gap-2">
                    <Bed className="w-4 h-4 text-blue-600" />
                    <div>
                      <p className="text-gray-500 text-xs">Beds</p>
                      <p className="font-semibold text-gray-900">
                        {hospital.availableBeds ?? 0} / {hospital.totalBeds ?? 0}
                      </p>
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-3 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-red-600" />
                    <div>
                      <p className="text-gray-500 text-xs">ICU Beds</p>
                      <p className="font-semibold text-gray-900">
                        {hospital.availableIcuBeds ?? hospital.icuBeds ?? 0}
                      </p>
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-3 flex items-center gap-2">
                    <Wind className="w-4 h-4 text-teal-600" />
                    <div>
                      <p className="text-gray-500 text-xs">Ventilators</p>
                      <p className="font-semibold text-gray-900">
                        {hospital.availableVentilators ?? hospital.ventilators ?? 0}
                      </p>
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-3 flex items-center gap-2">
                    <Droplets className="w-4 h-4 text-indigo-600" />
                    <div>
                      <p className="text-gray-500 text-xs">Oxygen</p>
                      <p className="font-semibold text-gray-900">
                        {hospital.availableOxygenCylinders ?? hospital.oxygenCylinders ?? 0}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}