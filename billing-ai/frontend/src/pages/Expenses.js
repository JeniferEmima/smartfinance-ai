import React, { useEffect, useState } from 'react';
import api from '../utils/api';

const CATEGORIES = ['Food & Dining','Transport','Shopping','Entertainment','Health','Utilities','Education','Travel','Salary','Other'];
const MODES = ['cash','card','upi','netbanking','other'];
const STATUS_COLOR = { 'Food & Dining':'#f59e0b', Transport:'#3b82f6', Shopping:'#8b5cf6', Entertainment:'#ec4899', Health:'#10b981', Utilities:'#f97316', Education:'#06b6d4', Travel:'#6366f1', Salary:'#22c55e', Other:'#6b7280' };

export default function Expenses() {
  const [data, setData] = useState({ expenses:[], total:0, pages:1 });
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ search:'', category:'', paymentMode:'' });
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title:'', amount:'', category:'Food & Dining', date: new Date().toISOString().split('T')[0], description:'', paymentMode:'upi' });
  const [aiLoading, setAiLoading] = useState(false);
  const [aiInsight, setAiInsight] = useState('');
  const [saving, setSaving] = useState(false);

  const fetch = () => {
    setLoading(true);
    const p = new URLSearchParams({ page, limit:10, ...filters });
    api.get(`/expenses?${p}`).then(r => { setData(r.data); setLoading(false); }).catch(() => setLoading(false));
  };

  useEffect(fetch, [page, filters]);

  const aiCategorize = async () => {
    if (!form.title) return;
    setAiLoading(true);
    try {
      const { data } = await api.post('/ai/categorize', { title: form.title, amount: form.amount, description: form.description });
      setForm(f => ({ ...f, category: data.category || f.category }));
      setAiInsight(data.insight || '');
    } catch { setAiInsight('AI unavailable'); }
    finally { setAiLoading(false); }
  };

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      await api.post('/expenses', { ...form, amount: Number(form.amount), aiInsight });
      setShowModal(false);
      setForm({ title:'', amount:'', category:'Food & Dining', date: new Date().toISOString().split('T')[0], description:'', paymentMode:'upi' });
      setAiInsight(''); fetch();
    } catch(err) { alert(err.response?.data?.message || 'Error'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete?')) return;
    await api.delete(`/expenses/${id}`); fetch();
  };

  return (
    <div style={S.page}>
      <div style={S.header}>
        <h2 style={S.heading}>💸 Expenses</h2>
        <button style={S.addBtn} onClick={() => setShowModal(true)}>+ Add Expense</button>
      </div>

      {/* Filters */}
      <div style={S.filterRow}>
        <input style={S.input} placeholder="Search..." value={filters.search} onChange={e => setFilters({...filters, search:e.target.value})} />
        <select style={S.select} value={filters.category} onChange={e => setFilters({...filters, category:e.target.value})}>
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select style={S.select} value={filters.paymentMode} onChange={e => setFilters({...filters, paymentMode:e.target.value})}>
          <option value="">All Modes</option>
          {MODES.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
        </select>
      </div>

      {/* Table */}
      <div style={S.tableWrap}>
        {loading ? <div style={S.center}>Loading...</div> : (
          <table style={S.table}>
            <thead><tr style={S.thead}>
              {['Title','Category','Amount','Mode','AI Insight','Date',''].map(h => <th key={h} style={S.th}>{h}</th>)}
            </tr></thead>
            <tbody>
              {data.expenses.length === 0
                ? <tr><td colSpan={7} style={S.empty}>No expenses found. Add your first one!</td></tr>
                : data.expenses.map(e => (
                  <tr key={e._id} style={S.tr}>
                    <td style={S.td}><strong style={{color:'#e8f5e8'}}>{e.title}</strong></td>
                    <td style={S.td}>
                      <span style={{...S.catBadge, background: (STATUS_COLOR[e.category]||'#6b7280')+'22', color: STATUS_COLOR[e.category]||'#6b7280'}}>
                        {e.category}
                      </span>
                    </td>
                    <td style={S.td}><strong style={{color:'#ef4444'}}>₹{e.amount.toLocaleString('en-IN')}</strong></td>
                    <td style={S.td}><span style={S.modeBadge}>{e.paymentMode?.toUpperCase()}</span></td>
                    <td style={{...S.td, maxWidth:200, fontSize:12, color:'#4a7a4a'}}>{e.aiInsight || '—'}</td>
                    <td style={S.td}>{new Date(e.date).toLocaleDateString('en-IN')}</td>
                    <td style={S.td}>
                      <button style={S.delBtn} onClick={() => handleDelete(e._id)}>🗑</button>
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      <div style={S.pagination}>
        <button style={S.pgBtn} disabled={page===1} onClick={()=>setPage(p=>p-1)}>← Prev</button>
        <span style={{color:'#4a7a4a',fontSize:13}}>Page {page} of {data.pages} ({data.total} total)</span>
        <button style={S.pgBtn} disabled={page>=data.pages} onClick={()=>setPage(p=>p+1)}>Next →</button>
      </div>

      {/* Add Modal */}
      {showModal && (
        <div style={S.overlay}>
          <div style={S.modal}>
            <div style={S.modalHeader}>
              <h3 style={S.modalTitle}>Add Expense</h3>
              <button style={S.closeBtn} onClick={() => { setShowModal(false); setAiInsight(''); }}>✕</button>
            </div>
            <form onSubmit={handleSave}>
              <div style={S.formGrid}>
                <div style={S.field}>
                  <label style={S.label}>Title</label>
                  <input style={S.minput} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required placeholder="e.g. Lunch at restaurant" />
                </div>
                <div style={S.field}>
                  <label style={S.label}>Amount (₹)</label>
                  <input style={S.minput} type="number" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} required min={1} />
                </div>
                <div style={S.field}>
                  <label style={S.label}>Category</label>
                  <select style={S.minput} value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>
                    {CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div style={S.field}>
                  <label style={S.label}>Payment Mode</label>
                  <select style={S.minput} value={form.paymentMode} onChange={e=>setForm({...form,paymentMode:e.target.value})}>
                    {MODES.map(m=><option key={m} value={m}>{m.toUpperCase()}</option>)}
                  </select>
                </div>
                <div style={S.field}>
                  <label style={S.label}>Date</label>
                  <input style={S.minput} type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})} />
                </div>
                <div style={{...S.field, gridColumn:'span 2'}}>
                  <label style={S.label}>Description</label>
                  <input style={S.minput} value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Optional details..." />
                </div>
              </div>

              {/* AI Categorize Button */}
              <button type="button" style={S.aiCatBtn} onClick={aiCategorize} disabled={aiLoading||!form.title}>
                {aiLoading ? '⏳ AI Thinking...' : '🤖 AI Auto-Categorize'}
              </button>

              {aiInsight && (
                <div style={S.aiInsightBox}>
                  <strong style={{color:'#10b981'}}>🤖 AI Insight:</strong> {aiInsight}
                </div>
              )}

              <div style={S.modalBtns}>
                <button type="button" style={S.cancelBtn} onClick={()=>setShowModal(false)}>Cancel</button>
                <button type="submit" style={S.saveBtn} disabled={saving}>{saving?'Saving...':'Add Expense'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const S = {
  page:{
  padding:'24px',
  overflowY:'auto',
  minHeight:'100vh',
  width:'100%',
  boxSizing:'border-box'
},
  header:{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20},
  heading:{margin:0,fontSize:22,fontWeight:700,color:'#e8f5e8'},
  addBtn:{padding:'10px 20px',background:'#10b981',color:'#fff',border:'none',borderRadius:8,fontWeight:600,cursor:'pointer'},
  filterRow:{display:'flex',gap:12,marginBottom:20,flexWrap:'wrap'},
  input:{padding:'9px 14px',background:'#0d130d',border:'1px solid #1a2e1a',borderRadius:8,color:'#e8f5e8',fontSize:14,minWidth:200},
  select:{padding:'9px 14px',background:'#0d130d',border:'1px solid #1a2e1a',borderRadius:8,color:'#e8f5e8',fontSize:14},
  tableWrap:{background:'#0d130d',border:'1px solid #1a2e1a',borderRadius:12,overflow:'hidden'},
  table:{width:'100%',borderCollapse:'collapse'},
  thead:{background:'#0a100a'},
  th:{padding:'12px 16px',textAlign:'left',fontSize:12,fontWeight:700,color:'#4a7a4a',borderBottom:'1px solid #1a2e1a'},
  tr:{borderBottom:'1px solid #0f1f0f'},
  td:{padding:'12px 16px',fontSize:14,color:'#a0c8a0'},
  catBadge:{padding:'3px 10px',borderRadius:20,fontSize:11,fontWeight:600},
  modeBadge:{padding:'3px 8px',background:'rgba(59,130,246,0.1)',color:'#60a5fa',borderRadius:4,fontSize:11,fontWeight:600},
  delBtn:{background:'none',border:'none',cursor:'pointer',fontSize:16,color:'#4a7a4a'},
  empty:{textAlign:'center',padding:'40px',color:'#4a7a4a'},
  center:{padding:'40px',textAlign:'center',color:'#4a7a4a'},
  pagination:{display:'flex',alignItems:'center',justifyContent:'center',gap:16,marginTop:16},
  pgBtn:{padding:'8px 18px',border:'1px solid #1a2e1a',borderRadius:8,background:'#0d130d',color:'#4a7a4a',cursor:'pointer',fontSize:13},
  overlay:{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000},
  modal:{background:'#0d130d',border:'1px solid #1a2e1a',borderRadius:16,padding:'28px',width:'100%',maxWidth:580,maxHeight:'90vh',overflowY:'auto'},
  modalHeader:{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20},
  modalTitle:{margin:0,fontSize:18,fontWeight:700,color:'#e8f5e8'},
  closeBtn:{background:'none',border:'none',color:'#4a7a4a',fontSize:18,cursor:'pointer'},
  formGrid:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginBottom:16},
  field:{display:'flex',flexDirection:'column',gap:6},
  label:{fontSize:12,fontWeight:600,color:'#4a7a4a'},
  minput:{padding:'10px 12px',background:'#0a100a',border:'1px solid #1a2e1a',borderRadius:8,color:'#e8f5e8',fontSize:14,outline:'none'},
  aiCatBtn:{width:'100%',padding:'11px',background:'rgba(16,185,129,0.1)',color:'#10b981',border:'1px solid rgba(16,185,129,0.3)',borderRadius:8,fontWeight:600,cursor:'pointer',marginBottom:12,fontSize:14},
  aiInsightBox:{background:'rgba(16,185,129,0.05)',border:'1px solid rgba(16,185,129,0.15)',borderRadius:8,padding:'12px',marginBottom:16,fontSize:13,color:'#a0c8a0',lineHeight:1.6},
  modalBtns:{display:'flex',gap:12,justifyContent:'flex-end'},
  cancelBtn:{padding:'10px 20px',border:'1px solid #1a2e1a',borderRadius:8,background:'transparent',color:'#4a7a4a',cursor:'pointer'},
  saveBtn:{padding:'10px 24px',background:'#10b981',color:'#fff',border:'none',borderRadius:8,fontWeight:600,cursor:'pointer'},
};
