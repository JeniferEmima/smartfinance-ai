import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import api from '../../utils/api';

const COLORS = ['#10b981','#3b82f6','#8b5cf6','#f59e0b','#ef4444','#ec4899'];

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [analysis, setAnalysis] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats').then(r => { setStats(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const getAIAnalysis = async () => {
    setLoadingAI(true);
    try {
      const { data } = await api.post('/ai/analyze');
      setAnalysis(data.analysis);
    } catch { setAnalysis('AI analysis unavailable. Please check your Gemini API key.'); }
    finally { setLoadingAI(false); }
  };

  if (loading) return <div style={S.center}>Loading dashboard...</div>;
  if (!stats) return <div style={S.center}>Failed to load</div>;

  const change = stats.prevMonthExpenses > 0
    ? (((stats.monthExpenses - stats.prevMonthExpenses) / stats.prevMonthExpenses) * 100).toFixed(1)
    : 0;

  const cards = [
    { label:'Total Expenses', value:`₹${stats.totalExpenses.toLocaleString('en-IN')}`, icon:'💸', color:'#ef4444' },
    { label:'This Month',     value:`₹${stats.monthExpenses.toLocaleString('en-IN')}`, icon:'📅', color:'#f59e0b', sub: `${change > 0 ? '↑' : '↓'} ${Math.abs(change)}% vs last month` },
    { label:'Bills Raised',   value:stats.totalBills, icon:'🧾', color:'#3b82f6' },
    { label:'Revenue Collected', value:`₹${stats.paidBillsTotal.toLocaleString('en-IN')}`, icon:'💰', color:'#10b981' },
    { label:'Pending Bills',  value:stats.pendingBills, icon:'⏳', color:'#f59e0b' },
    { label:'Overdue Bills',  value:stats.overdueCount, icon:'🚨', color:'#ef4444' },
  ];

  return (
    <div style={S.page}>
      <div style={S.header}>
        <div>
          <h2 style={S.heading}>📊 Dashboard</h2>
          <p style={S.subheading}>Your financial overview at a glance</p>
        </div>
        <button style={S.aiBtn} onClick={getAIAnalysis} disabled={loadingAI}>
          {loadingAI ? '⏳ Analyzing...' : '🤖 AI Spending Analysis'}
        </button>
      </div>

      {/* AI Analysis Box */}
      {analysis && (
        <div style={S.aiBox}>
          <div style={S.aiBoxTitle}>🤖 Gemini AI Insights</div>
          <div style={S.aiBoxContent}>{analysis}</div>
        </div>
      )}

      {/* Stat Cards */}
      <div style={S.grid}>
        {cards.map(c => (
          <div key={c.label} style={{...S.card, borderTop:`3px solid ${c.color}`}}>
            <div style={S.cardTop}>
              <span style={S.cardIcon}>{c.icon}</span>
              <div style={{...S.cardValue, color:c.color}}>{c.value}</div>
            </div>
            <div style={S.cardLabel}>{c.label}</div>
            {c.sub && <div style={S.cardSub}>{c.sub}</div>}
          </div>
        ))}
      </div>

      {/* Charts */}
      <div style={S.chartsRow}>
        <div style={S.chartBox}>
          <h3 style={S.chartTitle}>📈 Monthly Trend</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats.monthlyTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a2e1a" />
              <XAxis dataKey="month" tick={{fill:'#4a7a4a',fontSize:12}} />
              <YAxis tick={{fill:'#4a7a4a',fontSize:11}} />
              <Tooltip contentStyle={{background:'#0d130d',border:'1px solid #1a2e1a',color:'#e8f5e8'}} formatter={v=>`₹${v.toLocaleString('en-IN')}`} />
              <Bar dataKey="total" fill="#10b981" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={S.chartBox}>
          <h3 style={S.chartTitle}>🍩 Category Breakdown</h3>
          {stats.categoryBreakdown.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={stats.categoryBreakdown} dataKey="total" nameKey="_id" cx="50%" cy="50%" outerRadius={80} label={({_id})=>_id}>
                  {stats.categoryBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i%COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={v=>`₹${v.toLocaleString('en-IN')}`} contentStyle={{background:'#0d130d',border:'1px solid #1a2e1a',color:'#e8f5e8'}} />
              </PieChart>
            </ResponsiveContainer>
          ) : <div style={S.empty}>No data yet</div>}
        </div>
      </div>

      {/* Recent Expenses */}
      <div style={S.recentBox}>
        <h3 style={S.chartTitle}>🕐 Recent Expenses</h3>
        {stats.recentExpenses.length === 0
          ? <div style={S.empty}>No expenses yet</div>
          : stats.recentExpenses.map(e => (
            <div key={e._id} style={S.recentItem}>
              <div>
                <div style={S.recentTitle}>{e.title}</div>
                <div style={S.recentMeta}>{e.category} · {new Date(e.date).toLocaleDateString('en-IN')}</div>
              </div>
              <div style={S.recentAmt}>₹{e.amount.toLocaleString('en-IN')}</div>
            </div>
          ))
        }
      </div>
    </div>
  );
}

const S = {
  page:{padding:'24px',overflowY:'auto',height:'100%'},
  center:{display:'flex',alignItems:'center',justifyContent:'center',height:'100%',color:'#4a7a4a'},
  header:{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:24,flexWrap:'wrap',gap:12},
  heading:{margin:0,fontSize:22,fontWeight:700,color:'#e8f5e8'},
  subheading:{margin:'4px 0 0',fontSize:14,color:'#4a7a4a'},
  aiBtn:{padding:'10px 20px',background:'rgba(16,185,129,0.15)',color:'#10b981',border:'1px solid rgba(16,185,129,0.3)',borderRadius:10,fontWeight:600,cursor:'pointer',fontSize:14},
  aiBox:{background:'rgba(16,185,129,0.05)',border:'1px solid rgba(16,185,129,0.2)',borderRadius:12,padding:'18px 20px',marginBottom:24},
  aiBoxTitle:{color:'#10b981',fontWeight:700,fontSize:14,marginBottom:10},
  aiBoxContent:{color:'#a0c8a0',fontSize:14,lineHeight:1.8,whiteSpace:'pre-line'},
  grid:{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))',gap:16,marginBottom:24},
  card:{background:'#0d130d',border:'1px solid #1a2e1a',borderRadius:12,padding:'18px'},
  cardTop:{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8},
  cardIcon:{fontSize:24},
  cardValue:{fontSize:22,fontWeight:800,letterSpacing:'-0.5px'},
  cardLabel:{fontSize:12,color:'#4a7a4a',fontWeight:500},
  cardSub:{fontSize:11,color:'#2a5a2a',marginTop:4},
  chartsRow:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20,marginBottom:24},
  chartBox:{background:'#0d130d',border:'1px solid #1a2e1a',borderRadius:12,padding:'20px'},
  chartTitle:{margin:'0 0 16px',fontSize:15,fontWeight:700,color:'#e8f5e8'},
  recentBox:{background:'#0d130d',border:'1px solid #1a2e1a',borderRadius:12,padding:'20px'},
  recentItem:{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'12px 0',borderBottom:'1px solid #1a2e1a'},
  recentTitle:{color:'#e8f5e8',fontSize:14,fontWeight:500},
  recentMeta:{color:'#4a7a4a',fontSize:12,marginTop:2},
  recentAmt:{color:'#ef4444',fontWeight:700,fontSize:15},
  empty:{color:'#4a7a4a',textAlign:'center',padding:'20px',fontSize:14},
};
