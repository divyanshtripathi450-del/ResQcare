import { useState } from 'react';
import {
  ShieldAlert,
  MapPin,
  Loader2,
  CheckCircle2,
  Phone,
  Ambulance,
  Building2,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../services/api';

export default function EmergencySOS() {
  const [guestPhone, setGuestPhone] = useState('');
  const [emergencyType, setEmergencyType] = useState('cardiac');
  const [description, setDescription] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [locLoading, setLocLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const [ambLoading, setAmbLoading] = useState(false);
  const [nearestAmbulance, setNearestAmbulance] = useState(null);
  const [ambError, setAmbError] = useState('');

  const getLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Browser geolocation support nahi karta');
      return;
    }

    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        toast.success('Location mil gayi!');
        setLocLoading(false);
      },
      () => {
        toast.error('Location permission deny ho gayi, manually enter karo');
        setLocLoading(false);
      }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!guestPhone.trim()) {
      toast.error('Phone number enter karo');
      return;
    }
    if (!latitude || !longitude) {
      toast.error('Pehle GPS location lo ya latitude/longitude enter karo');
      return;
    }

    setSubmitting(true);
    setResult(null);
    setNearestAmbulance(null);
    setAmbError('');

    try {
      const payload = {
        guestPhone: guestPhone.trim(),
        emergencyType,
        description,
        latitude: Number(latitude),
        longitude: Number(longitude),
      };

      const res = await API.post('/emergency/sos', payload);
      console.log('SOS Response:', res.data);
      setResult(res.data);
      toast.success('Emergency SOS bhej diya gaya!');

      const emergencyId =
        res.data?._id || res.data?.emergency?._id || res.data?.data?._id;

      // SOS create hote hi turant nearest ambulance find karo
      if (emergencyId) {
        setAmbLoading(true);
        try {
          const ambRes = await API.get(
            `/emergency/${emergencyId}/nearest-ambulance`
          );
          console.log('Nearest Ambulance Response:', ambRes.data);
          setNearestAmbulance({
            ...(ambRes.data?.nearestAmbulance || ambRes.data),
            distanceInKm: ambRes.data?.distanceInKm,
          });
        } catch (ambErr) {
          console.error('Ambulance Error:', ambErr.response?.data || ambErr);
          setAmbError(
            ambErr.response?.data?.message ||
              'Abhi aas-paas koi available ambulance nahi mili.'
          );
        } finally {
          setAmbLoading(false);
        }
      }
    } catch (err) {
      console.error('SOS Error:', err.response?.data || err);
      toast.error(err.response?.data?.message || 'SOS request fail ho gayi');
    } finally {
      setSubmitting(false);
    }
  };

  const requestId =
    result?._id || result?.emergency?._id || result?.data?._id || 'Saved';

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Emergency SOS</h1>
            <p className="text-sm text-gray-600">
              1-Click SOS — turant nearest ambulance aur hospital ko request bhejo
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone Number *
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                required
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full border border-gray-300 rounded-lg pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Emergency Type
            </label>
            <select
              value={emergencyType}
              onChange={(e) => setEmergencyType(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              <option value="cardiac">Cardiac / Heart Attack</option>
              <option value="accident">Road Accident / Trauma</option>
              <option value="breathing">Breathing Difficulty</option>
              <option value="stroke">Stroke</option>
              <option value="other">Other Emergency</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description (Optional)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Patient ki condition briefly likho..."
              className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-sm font-medium text-gray-700">Location *</label>
              <button
                type="button"
                onClick={getLocation}
                disabled={locLoading}
                className="text-xs font-medium text-red-600 hover:underline inline-flex items-center gap-1"
              >
                {locLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <MapPin className="w-3.5 h-3.5" />
                )}
                Use My GPS Location
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                step="any"
                required
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="Latitude (e.g. 28.4744)"
                className="w-full border border-gray-300 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
              <input
                type="number"
                step="any"
                required
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="Longitude (e.g. 77.5040)"
                className="w-full border border-gray-300 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white font-semibold py-3 rounded-lg transition inline-flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
            Send Emergency SOS
          </button>
        </form>

        {/* SOS Created Card */}
        {result && (
          <div className="mt-6 bg-green-50 border border-green-200 rounded-xl p-4">
            <p className="text-green-800 font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              SOS Request Created!
            </p>
            <p className="text-xs text-green-700 mt-2 break-all">
              Request ID: {requestId}
            </p>
          </div>
        )}

        {/* Ambulance Loading */}
        {ambLoading && (
          <div className="mt-4 bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center gap-2 text-sm text-blue-700">
            <Loader2 className="w-4 h-4 animate-spin" />
            Nearest available ambulance dhoondh rahe hain...
          </div>
        )}

        {/* Ambulance Error */}
        {ambError && (
          <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-2 text-sm text-amber-800">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{ambError}</span>
          </div>
        )}

        {/* Nearest Ambulance Result */}
        {nearestAmbulance && (
          <div className="mt-4 bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-2">
            <p className="text-blue-900 font-semibold flex items-center gap-2">
              <Ambulance className="w-5 h-5 text-blue-600" />
              Nearest Ambulance Found
            </p>

            <div className="text-sm text-gray-700 space-y-1">
              <p>
                <span className="font-medium">Vehicle:</span>{' '}
                {nearestAmbulance.vehicleNumber ||
                  nearestAmbulance.ambulanceNumber ||
                  nearestAmbulance.name ||
                  'N/A'}
              </p>
              <p>
                <span className="font-medium">Distance:</span>{' '}
                {nearestAmbulance.distanceInKm ??
                  nearestAmbulance.distanceKm ??
                  nearestAmbulance.distance ??
                  'N/A'}{' '}
                km
              </p>
              {(nearestAmbulance.hospital?.hospitalName ||
                nearestAmbulance.hospital?.name) && (
                <p className="flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-blue-600" />
                  <span>
                    <span className="font-medium">Hospital:</span>{' '}
                    {nearestAmbulance.hospital.hospitalName ||
                      nearestAmbulance.hospital.name}
                    {nearestAmbulance.hospital.city
                      ? ` (${nearestAmbulance.hospital.city})`
                      : ''}
                  </span>
                </p>
              )}
              {(nearestAmbulance.driverPhone ||
                nearestAmbulance.hospital?.phone) && (
                <p className="flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-blue-600" />
                  <span>
                    <span className="font-medium">Contact:</span>{' '}
                    {nearestAmbulance.driverPhone ||
                      nearestAmbulance.hospital?.phone}
                  </span>
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}