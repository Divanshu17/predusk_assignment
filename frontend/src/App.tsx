import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/Navbar';
import DashboardPage from './pages/DashboardPage';
import UploadPage from './pages/UploadPage';
import JobDetailPage from './pages/JobDetailPage';

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <div className="app-wrapper">
        <Navbar />
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/jobs/:jobId" element={<JobDetailPage />} />
        </Routes>
      </div>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: 'var(--bg-card)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-md)',
            fontFamily: "'Inter', sans-serif",
            fontSize: '0.875rem',
          },
          success: { iconTheme: { primary: 'var(--status-completed)', secondary: 'var(--bg-card)' } },
          error:   { iconTheme: { primary: 'var(--status-failed)',    secondary: 'var(--bg-card)' } },
        }}
      />
    </BrowserRouter>
  );
};

export default App;
