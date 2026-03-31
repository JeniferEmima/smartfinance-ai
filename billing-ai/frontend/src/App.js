import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { store } from './store';
import { loadUser } from './store/slices/authSlice';
import { Login, Register } from './components/auth/Auth';
import Layout from './components/layout/Layout';
import Dashboard from './components/dashboard/Dashboard';
import Expenses from './pages/Expenses';
import Bills from './pages/Bills';
import AIAssistant from './pages/AIAssistant';

function AppRoutes() {
  const dispatch = useDispatch();
  const { isAuthenticated, loading } = useSelector(s => s.auth);
  useEffect(() => { dispatch(loadUser()); }, [dispatch]);

  if (loading) return (
    <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',background:'#0a0a0a',color:'#10b981',fontSize:18}}>
      💰 Loading SmartFinance AI...
    </div>
  );

  return (
    <Routes>
      <Route path="/login"    element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/" element={isAuthenticated ? <Layout /> : <Navigate to="/login" />}>
        <Route index element={<Navigate to="/dashboard" />} />
        <Route path="dashboard"    element={<Dashboard />} />
        <Route path="expenses"     element={<Expenses />} />
        <Route path="bills"        element={<Bills />} />
        <Route path="ai-assistant" element={<AIAssistant />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <BrowserRouter><AppRoutes /></BrowserRouter>
    </Provider>
  );
}
