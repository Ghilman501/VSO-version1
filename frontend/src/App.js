import '@/index.css';
import '@/App.css';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import Landing from '@/pages/Landing';
import Dashboard from '@/pages/Dashboard';
import AIQuery from '@/pages/AIQuery';
import StreamManager from '@/pages/StreamManager';
import StabilizeOnly from '@/pages/StabilizeOnly';
import Analysis from '@/pages/Analysis';
import Pricing from '@/pages/Pricing';
import { Toaster } from '@/components/ui/sonner';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/ai-query" element={<ProtectedRoute><AIQuery /></ProtectedRoute>} />
          <Route path="/streams" element={<ProtectedRoute><StreamManager /></ProtectedRoute>} />
          <Route path="/stabilize" element={<ProtectedRoute><StabilizeOnly /></ProtectedRoute>} />
          <Route path="/analysis" element={<ProtectedRoute><Analysis /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" />
    </AuthProvider>
  );
}

export default App;
