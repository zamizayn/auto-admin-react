import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/useAuthStore';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ProjectLayout from './components/Admin/ProjectLayout';
import DynamicTablePage from './pages/Admin/DynamicTablePage';
import ProjectDashboard from './pages/Admin/ProjectDashboard';
import SqlConsole from './pages/Admin/SqlConsole';

const App: React.FC = () => {
  const { token } = useAuthStore();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={!token ? <Login /> : <Navigate to="/" />} />
        <Route path="/register" element={!token ? <Register /> : <Navigate to="/" />} />
        
        <Route path="/" element={token ? <Dashboard /> : <Navigate to="/login" />} />
        
        <Route path="/project/:projectId" element={token ? <ProjectLayout /> : <Navigate to="/login" />}>
          <Route index element={<ProjectDashboard />} />
          <Route path="console" element={<SqlConsole />} />
          <Route path="table/:tableName" element={<DynamicTablePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
