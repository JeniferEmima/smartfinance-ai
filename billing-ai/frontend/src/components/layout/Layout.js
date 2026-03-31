import React, { useState } from 'react';
import { Link, useLocation, Outlet, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store/slices/authSlice';

const NAV = [
  { path:'/dashboard',  icon:'📊', label:'Dashboard' },
  { path:'/expenses',   icon:'💸', label:'Expenses' },
  { path:'/bills',      icon:'🧾', label:'Bills' },
  { path:'/ai-assistant',icon:'🤖',label:'AI Assistant' },
];

export default function Layout() {
  const { isAuthenticated, user } = useSelector(s => s.auth);
  const dispatch = useDispatch();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  if (!isAuthenticated) return <Navigate to="/login" />;

  return (
    <div style={S.wrap}>
      <aside style={{...S.sidebar, width: collapsed ? 68 : 230}}>
        <div style={S.brand} onClick={() => setCollapsed(!collapsed)}>
          <span style={S.brandIcon}>💰</span>
          {!collapsed && <span style={S.brandText}>SmartFinance</span>}
        </div>
        {!collapsed && <div style={S.aiTag}>✨ Gemini AI Powered</div>}
        <nav style={S.nav}>
          {NAV.map(item => {
            const active = location.pathname === item.path;
            return (
              <Link key={item.path} to={item.path} style={{
                ...S.navItem,
                background: active ? 'rgba(16,185,129,0.15)' : 'transparent',
                color: active ? '#10b981' : '#4a7a4a',
                borderLeft: active ? '3px solid #10b981' : '3px solid transparent',
                justifyContent: collapsed ? 'center' : 'flex-start',
              }}>
                <span style={S.navIcon}>{item.icon}</span>
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>
        <div style={S.userSec}>
          {!collapsed && <div style={S.userName}>👤 {user?.name}</div>}
          <button style={S.logoutBtn} onClick={() => dispatch(logout())} title="Logout">
            {collapsed ? '🚪' : '🚪 Logout'}
          </button>
        </div>
      </aside>
      <main style={S.main}><Outlet /></main>
    </div>
  );
}

const S = {
  wrap:{display:'flex',height:'100vh',overflow:'hidden',background:'#0a0a0a'},
  main:{
  flex:1,
  height:'100vh',
  overflowY:'auto',
  background:'#0a0a0a'
},
  sidebar:{background:'#0d130d',borderRight:'1px solid #1a2e1a',display:'flex',flexDirection:'column',transition:'width 0.2s',flexShrink:0},
  brand:{display:'flex',alignItems:'center',gap:10,padding:'20px 16px',cursor:'pointer',borderBottom:'1px solid #1a2e1a'},
  brandIcon:{fontSize:24},
  brandText:{color:'#e8f5e8',fontWeight:800,fontSize:16,whiteSpace:'nowrap'},
  aiTag:{padding:'6px 14px',margin:'8px 10px',background:'rgba(16,185,129,0.08)',border:'1px solid rgba(16,185,129,0.2)',borderRadius:20,fontSize:11,color:'#10b981',textAlign:'center',whiteSpace:'nowrap'},
  nav:{flex:1,padding:'8px',display:'flex',flexDirection:'column',gap:2},
  navItem:{display:'flex',alignItems:'center',gap:12,padding:'11px 12px',borderRadius:'0 8px 8px 0',textDecoration:'none',fontSize:14,fontWeight:500,transition:'all 0.15s',whiteSpace:'nowrap'},
  navIcon:{fontSize:18,flexShrink:0},
  userSec:{padding:'12px 8px',borderTop:'1px solid #1a2e1a'},
  userName:{color:'#4a7a4a',fontSize:12,padding:'4px 8px',marginBottom:6,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'},
  logoutBtn:{width:'100%',padding:'9px',background:'#0d1f0d',color:'#4a7a4a',border:'1px solid #1a2e1a',borderRadius:8,cursor:'pointer',fontSize:13},
};
