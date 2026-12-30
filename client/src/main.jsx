import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Landing, Auth } from './Public';
import Dashboard from './Dashboard';
import './index.css';
const Private = () => localStorage.token ? <Dashboard /> : <Navigate to="/login" />;
createRoot(document.getElementById('root')).render(
  <BrowserRouter><Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/login" element={<Auth key="in" />} />
    <Route path="/register" element={<Auth key="up" register />} />
    <Route path="/dashboard" element={<Private />} />
  </Routes></BrowserRouter>);
