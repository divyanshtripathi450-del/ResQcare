import { useEffect, useState } from 'react';
import { Loader2, CheckCircle2, Scale } from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../services/api';

// Safely display numbers, strings, or nested objects inside <td>
function formatVal(val) {
  if (val === null || val === undefined) return 0;
  if (typeof val === 'number' || typeof val === 'string') return val;
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'object') {
    if (val.available !== undefined && val.total !== undefined) {
      return `${val.available} / ${val.total}`;
    }
    if (val.available !== undefined) return val.available;
    if (val.count !== undefined) return val.count;
    const keys = Object.keys(val);
    return keys.length === 0 ? '-' : JSON.stringify(val);
  }
  return String(val);
}

export default function Compare() {
  const [hospitals, setHospitals] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [comparedList, setComparedList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    const fetchHospitals = async () => {
      try {
        const res = await API.get('/hospitals');
        const list = Array.isArray(res.data)
          ? res.data
          : res.data.hospitals || res.data.data || [];
        setHospitals(list);
      } catch (err) {
        toast.error('Hospitals load nahi ho paaye');
      } finally {
        setLoading(false);
      }
    };

    fetchHospitals();
  }, []);

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 5) {
        toast.error('Maximum 5 hospitals compare kar sakte ho');
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleCompare = async () => {
    if (selectedIds.length < 2) {
      toast.error('Kam se kam 2 hospitals select karo');
      return;
    }

    setComparing(true);
    try {
      const res = await API.post('/hospitals/compare', {
        hospitalIds: selectedIds,
      });
      console.log('Compare API response:', res.data);

      const data = res.data;
      const list = Array.isArray(data)
        ? data
        : data.comparison ||
          data.hospitals ||
          data.comparedHospitals ||
          data.results ||
          data.data ||
          [];

      setComparedList(Array.isArray(list) ? list : []);
      toast.success('Comparison ready!');
    } catch (err) {
      console.error('Compare API error:', err.response?.data || err);
      toast.error(err.response?.data?.message || 'Comparison fail ho gaya');
    } finally {
      setComparing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          <Scale className="w-8 h-8 text-red-600" />
          Compare Hospitals
        </h1>
        <p className="text-gray-600 mt-1">
          2 se 5 hospitals select karo aur unke beds &amp; facilities side-by-side dekho.
        </p>
      </div>

      {/* Selection Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {hospitals.map((hospital) => {
          const isSelected = selectedIds.includes(hospital._id);
          return (
            <button
              key={hospital._id}
              onClick={() => toggleSelect(hospital._id)}
              className={`text-left p-4 rounded-xl border-2 transition flex items-start justify-between gap-3 ${
                isSelected
                  ? 'border-red-600 bg-red-50'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div>
                <p className="font-semibold text-gray-900">
                  {hospital.hospitalName || hospital.name || 'Unnamed Hospital'}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Beds: {formatVal(hospital.availableBeds)} / {formatVal(hospital.totalBeds)}
                </p>
              </div>
              {isSelected && <CheckCircle2 className="w-5 h-5 text-red-600 shrink-0" />}
            </button>
          );
        })}
      </div>

      <button
        onClick={handleCompare}
        disabled={comparing || selectedIds.length < 2}
        className="bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white font-medium px-6 py-2.5 rounded-lg transition inline-flex items-center gap-2"
      >
        {comparing && <Loader2 className="w-4 h-4 animate-spin" />}
        Compare Selected ({selectedIds.length})
      </button>

      {/* Comparison Table */}
      {comparedList.length > 0 && (
        <div className="mt-10 bg-white border border-gray-200 rounded-xl overflow-x-auto shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 font-semibold text-gray-700">Metric</th>
                {comparedList.map((h) => (
                  <th key={h._id || h.id} className="px-6 py-4 font-semibold text-gray-900">
                    {formatVal(h.hospitalName || h.name)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              <tr>
                <td className="px-6 py-3 font-medium text-gray-600">Available Beds</td>
                {comparedList.map((h) => (
                  <td key={h._id || h.id} className="px-6 py-3 text-gray-900">
                    {formatVal(h.availableBeds ?? h.beds)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-6 py-3 font-medium text-gray-600">Total Beds</td>
                {comparedList.map((h) => (
                  <td key={h._id || h.id} className="px-6 py-3 text-gray-900">
                    {formatVal(h.totalBeds)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-6 py-3 font-medium text-gray-600">ICU Beds</td>
                {comparedList.map((h) => (
                  <td key={h._id || h.id} className="px-6 py-3 text-gray-900">
                    {formatVal(h.availableIcuBeds ?? h.icuBeds)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-6 py-3 font-medium text-gray-600">Ventilators</td>
                {comparedList.map((h) => (
                  <td key={h._id || h.id} className="px-6 py-3 text-gray-900">
                    {formatVal(h.availableVentilators ?? h.ventilators)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-6 py-3 font-medium text-gray-600">Oxygen Cylinders</td>
                {comparedList.map((h) => (
                  <td key={h._id || h.id} className="px-6 py-3 text-gray-900">
                    {formatVal(h.availableOxygenCylinders ?? h.oxygenCylinders)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}