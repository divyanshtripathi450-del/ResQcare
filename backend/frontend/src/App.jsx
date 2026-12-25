import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Hospitals from './pages/Hospitals';
import Compare from './pages/Compare';
import EmergencySOS from './pages/EmergencySOS';
import Login from './pages/Login';
import Register from './pages/Register';
import HospitalDashboard from './pages/HospitalDashboard';

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/hospitals" element={<Hospitals />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/sos" element={<EmergencySOS />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/hospital-dashboard" element={<HospitalDashboard />} />
        </Routes>
      </main>
    </div>
  );
}