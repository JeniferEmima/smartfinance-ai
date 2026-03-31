import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { login, register, clearError } from '../../store/slices/authSlice';

export function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const dispatch = useDispatch(); const navigate = useNavigate();
  const { loading, error, isAuthenticated } = useSelector(s => s.auth);
  useEffect(() => { if (isAuthenticated) navigate('/dashboard'); }, [isAuthenticated, navigate]);
  useEffect(() => () => dispatch(clearError()), [dispatch]);
  return (
    <div style={S.page}>
      <div style={S.card}>
        <div style={S.logo}>💰</div>
        <h2 style={S.title}>SmartFinance AI</h2>
        <p style={S.sub}>Billing & Expense Manager</p>
        {error && <div style={S.err}>{error}</div>}
        <form onSubmit={e => { e.preventDefault(); dispatch(login(form)); }}>
          {['email','password'].map(f => (
            <div key={f} style={S.field}>
              <label style={S.label}>{f.charAt(0).toUpperCase()+f.slice(1)}</label>
              <input style={S.input} type={f} value={form[f]} onChange={e => setForm({...form,[f]:e.target.value})} required />
            </div>
          ))}
          <button style={S.btn} disabled={loading}>{loading ? 'Signing in...' : 'Sign In'}</button>
        </form>
        <p style={S.link}>No account? <Link to="/register" style={{color:'#10b981'}}>Register</Link></p>
      </div>
    </div>
  );
}

export function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const dispatch = useDispatch(); const navigate = useNavigate();
  const { loading, error, isAuthenticated } = useSelector(s => s.auth);
  useEffect(() => { if (isAuthenticated) navigate('/dashboard'); }, [isAuthenticated, navigate]);
  useEffect(() => () => dispatch(clearError()), [dispatch]);
  return (
    <div style={S.page}>
      <div style={S.card}>
        <div style={S.logo}>💰</div>
        <h2 style={S.title}>Create Account</h2>
        <p style={S.sub}>SmartFinance AI</p>
        {error && <div style={S.err}>{error}</div>}
        <form onSubmit={e => { e.preventDefault(); dispatch(register(form)); }}>
          {[['name','Name','text'],['email','Email','email'],['password','Password','password']].map(([f,l,t]) => (
            <div key={f} style={S.field}>
              <label style={S.label}>{l}</label>
              <input style={S.input} type={t} value={form[f]} onChange={e => setForm({...form,[f]:e.target.value})} required />
            </div>
          ))}
          <button style={S.btn} disabled={loading}>{loading ? 'Creating...' : 'Get Started'}</button>
        </form>
        <p style={S.link}>Have account? <Link to="/login" style={{color:'#10b981'}}>Sign In</Link></p>
      </div>
    </div>
  );
}

const S = {
  page:{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'linear-gradient(135deg,#0a0a0a 0%,#0d1f0d 100%)'},
  card:{background:'#111',border:'1px solid #1a2e1a',borderRadius:16,padding:'40px 36px',width:'100%',maxWidth:400,boxShadow:'0 20px 60px rgba(0,0,0,0.5)'},
  logo:{fontSize:40,textAlign:'center',marginBottom:8},
  title:{textAlign:'center',margin:0,color:'#e8f5e8',fontWeight:700,fontSize:22},
  sub:{textAlign:'center',color:'#4a7a4a',marginTop:4,marginBottom:24},
  err:{background:'#2a0f0f',border:'1px solid #5a1a1a',color:'#f87171',padding:'10px 14px',borderRadius:8,marginBottom:16,fontSize:14},
  field:{marginBottom:16},
  label:{display:'block',marginBottom:6,fontWeight:600,color:'#6aaa6a',fontSize:13},
  input:{width:'100%',padding:'11px 14px',background:'#0d1a0d',border:'1px solid #1a3a1a',borderRadius:8,color:'#e8f5e8',fontSize:15,boxSizing:'border-box',outline:'none'},
  btn:{width:'100%',padding:'12px',background:'#10b981',color:'#fff',border:'none',borderRadius:8,fontSize:16,fontWeight:700,cursor:'pointer',marginTop:8},
  link:{textAlign:'center',marginTop:16,color:'#4a7a4a',fontSize:14},
};
