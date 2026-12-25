import { useState, useEffect } from 'react';
import {
  Activity,
  Ambulance,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  ShieldAlert,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../services/api';

export default function HospitalDashboard() {
  const [activeTab, setActiveTab] = useState('pending');
  const [pendingRequests, setPendingRequests] = useState([]);
  const [assignedRequests, setAssignedRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [pendingRes, assignedRes] = await Promise.all([
        API.get('/emergency/pending'),
        API.get('/emergency/assigned'),
      ]);
      setPendingRequests(pendingRes.data?.requests || []);
      setAssignedRequests(assignedRes.data?.requests || []);
    } catch (err) {
      console.error('Dashboard Fetch Error:', err.response?.data || err);
      toast.error(
        err.response?.data?.message ||
          'Requests load nahi ho paayi. Hospital account se login check karo.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAccept = async (id) => {
    setActionLoadingId(id);
    try {
      await API.patch(`/emergency/${id}/accept`);
      toast.success('Emergency request accept ho gayi!');
      await fetchData();
      setActiveTab('assigned');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Accept karne mein error aaya');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleAssignAmbulance = async (id) => {
    setActionLoadingId(id);
    try {
      const res = await API.patch(`/emergency/${id}/assign-ambulance`);
      const ambNo = res.data?.assignedAmbulance?.ambulanceNumber || 'Ambulance';
      toast.success(`${ambNo} assign ho gayi (${res.data?.distanceInKm} km)!`);
      await fetchData();
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Ambulance assign karne mein error aaya'
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleComplete = async (id) => {
    setActionLoadingId(id);
    try {
      await API.patch(`/emergency/${id}/status`, { status: 'completed' });
      toast.success('Request completed! Ambulance ab wapas available hai.');
      await fetchData();
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Status update karne mein error aaya'
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const requests = activeTab === 'pending' ? pendingRequests : assignedRequests;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Activity className="w-6 h-6 text-red-600" />
            Hospital Dashboard
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Pending & Guest SOS requests accept karo aur ambulance dispatch karo
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition self-start"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200 mb-6">
        <button
          onClick={() => setActiveTab('pending')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition ${
            activeTab === 'pending'
              ? 'border-red-600 text-red-600'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          Pending Queue ({pendingRequests.length})
        </button>
        <button
          onClick={() => setActiveTab('assigned')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition ${
            activeTab === 'assigned'
              ? 'border-red-600 text-red-600'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          Assigned / Active ({assignedRequests.length})
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-gray-500 gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          Requests load ho rahi hain...
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-12 text-center text-gray-500">
          <Clock className="w-8 h-8 mx-auto mb-2 text-gray-400" />
          <p className="font-medium">
            {activeTab === 'pending'
              ? 'Abhi koi pending emergency request nahi hai.'
              : 'Abhi koi assigned request nahi hai.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {requests.map((req) => {
            const name = req.isGuest
              ? `${req.guestName || 'Guest User'} (SOS)`
              : req.patient?.name || 'Patient';
            const phone = req.isGuest ? req.guestPhone : req.patient?.phone;
            const isBusy = actionLoadingId === req._id;

            return (
              <div
                key={req._id}
                className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 capitalize">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      {req.emergencyType}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 capitalize">
                      {req.status}
                    </span>
                    {req.isGuest && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                        1-Click Guest SOS
                      </span>
                    )}
                  </div>

                  <p className="font-semibold text-gray-900 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-gray-400" />
                    {name}
                  </p>

                  {req.description && (
                    <p className="text-sm text-gray-600">{req.description}</p>
                  )}

                  <div className="flex flex-wrap gap-4 text-xs text-gray-500 pt-1">
                    {phone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5" /> {phone}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {req.location}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2 shrink-0">
                  {req.status === 'pending' && (
                    <button
                      onClick={() => handleAccept(req._id)}
                      disabled={isBusy}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white rounded-lg transition"
                    >
                      {isBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                      Accept Request
                    </button>
                  )}

                  {req.status === 'accepted' && !req.assignedAmbulance && (
                    <button
                      onClick={() => handleAssignAmbulance(req._id)}
                      disabled={isBusy}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white rounded-lg transition"
                    >
                      {isBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Ambulance className="w-4 h-4" />
                      )}
                      Assign Ambulance
                    </button>
                  )}

                  {req.status === 'in-progress' && (
                    <button
                      onClick={() => handleComplete(req._id)}
                      disabled={isBusy}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-lg transition"
                    >
                      {isBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}