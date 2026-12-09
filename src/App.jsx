import { Routes, Route } from 'react-router-dom';
import { Layout } from './components/ui';
import Landing from './pages/Landing';
import Register from './pages/Register';
import HealthCard from './pages/HealthCard';
import Share from './pages/Share';
import Records from './pages/Records';
import Hospitals from './pages/Hospitals';
import Book from './pages/Book';
import Dashboard from './pages/Dashboard';
import Tourism from './pages/Tourism';
import Restore from './pages/Restore';
import Appointments from './pages/Appointments';
import MediGoApp from './components/medigo/MediGoApp';
import HospitalPortal from './components/medigo/HospitalPortal';
import AdminConsole from './components/medigo/AdminConsole';

export default function App() {
  return (
    <Routes>
      <Route index element={<MediGoApp />} />
      <Route path="hospital" element={<HospitalPortal />} />
      <Route path="admin" element={<AdminConsole />} />
      <Route element={<Layout />}>
        <Route path="legacy" element={<Landing />} />
        <Route path="register" element={<Register />} />
        <Route path="card" element={<HealthCard />} />
        <Route path="share" element={<Share />} />
        <Route path="records" element={<Records />} />
        <Route path="hospitals" element={<Hospitals />} />
        <Route path="book" element={<Book />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="tourism" element={<Tourism />} />
        <Route path="restore" element={<Restore />} />
        <Route path="appointments" element={<Appointments />} />
      </Route>
    </Routes>
  );
}
