import React, { useEffect, useState } from 'react';
import api from '../utils/api';

const STATUS_STYLE = {
  draft:   { bg:'rgba(107,114,128,0.15)', color:'#9ca3af' },
  sent:    { bg:'rgba(59,130,246,0.15)',  color:'#60a5fa' },
  paid:    { bg:'rgba(16,185,129,0.15)',  color:'#10b981' },
  overdue: { bg:'rgba(239,68,68,0.15)',   color:'#f87171' },
};

const emptyForm = () => ({
  clientName:'', clientEmail:'', clientPhone:'',
  items:[{ description:'', quantity:1, rate:0, amount:0 }],
  taxRate:18, discount:0, dueDate:'', notes:'', status:'draft'
});

export default function Bills() {
  const [data, setData] = useState({ bills:[], total:0, pages:1 });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [aiSummary, setAiSummary] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetch = () => {
    setLoading(true);
    const p = new URLSearchParams({ page, limit:10, ...(statusFilter&&{status:statusFilter}) });
    api.get(`/bills?${p}`).then(r => { setData(r.data); setLoading(false); }).catch(() => setLoading(false));
  };
  useEffect(fetch, [page, statusFilter]);

  const updateItem = (i, field, val) => {
    const items = [...form.items];
    items[i] = { ...items[i], [field]: val };
    if (field === 'quantity' || field === 'rate') {
      items[i].amount = (items[i].quantity || 0) * (items[i].rate || 0);
    }
    setForm({ ...form, items });
  };

  const addItem = () => setForm({ ...form, items: [...form.items, { description:'', quantity:1, rate:0, amount:0 }] });
  const removeItem = i => setForm({ ...form, items: form.items.filter((_, idx) => idx !== i) });

  const subtotal = form.items.reduce((s, i) => s + (i.amount||0), 0);
  const taxAmt = (subtotal * form.taxRate) / 100;
  const total = subtotal + taxAmt - (form.discount||0);

  const getAISummary = async () => {
    if (!form.clientName || form.items.length === 0) return;
    setAiLoading(true);
    try {
      const { data } = await api.post('/ai/bill-summary', { clientName: form.clientName, items: form.items, total });
      setAiSummary(data.summary);
    } catch { setAiSummary('AI unavailable'); }
    finally { setAiLoading(false); }
  };

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      await api.post('/bills', { ...form, aiSummary });
      setShowModal(false); setForm(emptyForm()); setAiSummary(''); fetch();
    } catch(err) { alert(err.response?.data?.message || 'Error'); }
    finally { setSaving(false); }
  };

  const updateStatus = async (id, status) => {
    await api.put(`/bills/${id}`, { status }); fetch();
  };

  return (
    <div style={S.page}>
      <div style={S.header}>
        <h2 style={S.heading}>🧾 Bills</h2>
        <button style={S.addBtn} onClick={() => setShowModal(true)}>+ Create Bill</button>
      </div>

      {/* Status filter */}
      <div style={S.filterRow}>
        {['','draft','sent','paid','overdue'].map(s => (
          <button key={s} style={{...S.filterBtn, background: statusFilter===s?'rgba(16,185,129,0.15)':'transparent', color: statusFilter===s?'#10b981':'#4a7a4a', border: statusFilter===s?'1px solid rgba(16,185,129,0.3)':'1px solid #1a2e1a'}}
            onClick={() => setStatusFilter(s)}>
            {s || 'All'}
          </button>
        ))}
      </div>

      {/* Bills Grid */}
      <div style={S.billsGrid}>
        {loading ? <div style={S.center}>Loading...</div>
          : data.bills.length === 0 ? <div style={S.center}>No bills found. Create your first bill!</div>
          : data.bills.map(b => (
            <div key={b._id} style={S.billCard}>
              <div style={S.billTop}>
                <div>
                  <div style={S.billNo}>{b.billNo}</div>
                  <div style={S.billClient}>{b.clientName}</div>
                </div>
                <span style={{...S.statusBadge, background:STATUS_STYLE[b.status]?.bg, color:STATUS_STYLE[b.status]?.color}}>
                  {b.status}
                </span>
              </div>
              {b.aiSummary && <div style={S.billSummary}>🤖 {b.aiSummary}</div>}
              <div style={S.billAmount}>₹{b.total?.toLocaleString('en-IN')}</div>
              <div style={S.billMeta}>
                {b.items?.length} item(s) · Due: {b.dueDate ? new Date(b.dueDate).toLocaleDateString('en-IN') : 'N/A'}
              </div>
              <div style={S.billActions}>
                {['draft','sent','paid','overdue'].map(s => (
                  <button key={s} style={{...S.statusBtn, opacity: b.status===s?1:0.4}} onClick={() => updateStatus(b._id, s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ))
        }
      </div>

      <div style={S.pagination}>
        <button style={S.pgBtn} disabled={page===1} onClick={()=>setPage(p=>p-1)}>← Prev</button>
        <span style={{color:'#4a7a4a',fontSize:13}}>Page {page} of {data.pages}</span>
        <button style={S.pgBtn} disabled={page>=data.pages} onClick={()=>setPage(p=>p+1)}>Next →</button>
      </div>

      {/* Create Bill Modal */}
      {showModal && (
        <div style={S.overlay}>
          <div style={S.modal}>
            <div style={S.modalHeader}>
              <h3 style={S.modalTitle}>Create Bill</h3>
              <button style={S.closeBtn} onClick={() => { setShowModal(false); setAiSummary(''); }}>✕</button>
            </div>
            <form onSubmit={handleSave}>
              <div style={S.formGrid}>
                <div style={S.field}><label style={S.label}>Client Name</label><input style={S.minput} value={form.clientName} onChange={e=>setForm({...form,clientName:e.target.value})} required /></div>
                <div style={S.field}><label style={S.label}>Client Email</label><input style={S.minput} type="email" value={form.clientEmail} onChange={e=>setForm({...form,clientEmail:e.target.value})} /></div>
                <div style={S.field}><label style={S.label}>Client Phone</label><input style={S.minput} value={form.clientPhone} onChange={e=>setForm({...form,clientPhone:e.target.value})} /></div>
                <div style={S.field}><label style={S.label}>Due Date</label><input style={S.minput} type="date" value={form.dueDate} onChange={e=>setForm({...form,dueDate:e.target.value})} /></div>
              </div>

              <div style={{marginBottom:16}}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                  <label style={S.label}>Items</label>
                  <button type="button" style={S.addItemBtn} onClick={addItem}>+ Add Item</button>
                </div>
                {form.items.map((item, i) => (
                  <div key={i} style={S.itemRow}>
                    <input style={{...S.minput,flex:2}} placeholder="Description" value={item.description} onChange={e=>updateItem(i,'description',e.target.value)} required />
                    <input style={{...S.minput,width:70}} type="number" placeholder="Qty" value={item.quantity} onChange={e=>updateItem(i,'quantity',+e.target.value)} min={1} />
                    <input style={{...S.minput,width:90}} type="number" placeholder="Rate ₹" value={item.rate} onChange={e=>updateItem(i,'rate',+e.target.value)} min={0} />
                    <span style={{color:'#10b981',fontWeight:700,minWidth:80}}>₹{item.amount.toLocaleString('en-IN')}</span>
                    {form.items.length > 1 && <button type="button" style={S.removeBtn} onClick={()=>removeItem(i)}>✕</button>}
                  </div>
                ))}
              </div>

              <div style={S.formGrid}>
                <div style={S.field}><label style={S.label}>Tax Rate (%)</label><input style={S.minput} type="number" value={form.taxRate} onChange={e=>setForm({...form,taxRate:+e.target.value})} /></div>
                <div style={S.field}><label style={S.label}>Discount (₹)</label><input style={S.minput} type="number" value={form.discount} onChange={e=>setForm({...form,discount:+e.target.value})} /></div>
              </div>

              <div style={S.totalsBox}>
                <div style={S.totalRow}><span>Subtotal</span><span>₹{subtotal.toLocaleString('en-IN')}</span></div>
                <div style={S.totalRow}><span>Tax ({form.taxRate}%)</span><span>₹{taxAmt.toLocaleString('en-IN')}</span></div>
                <div style={S.totalRow}><span>Discount</span><span>-₹{(form.discount||0).toLocaleString('en-IN')}</span></div>
                <div style={{...S.totalRow,borderTop:'1px solid #1a2e1a',paddingTop:8,marginTop:4}}><strong style={{color:'#e8f5e8'}}>Total</strong><strong style={{color:'#10b981',fontSize:18}}>₹{total.toLocaleString('en-IN')}</strong></div>
              </div>

              <button type="button" style={S.aiBillBtn} onClick={getAISummary} disabled={aiLoading||!form.clientName}>
                {aiLoading ? '⏳ Generating...' : '🤖 AI Generate Summary'}
              </button>
              {aiSummary && <div style={S.aiInsightBox}><strong style={{color:'#10b981'}}>🤖 AI Summary:</strong> {aiSummary}</div>}

              <div style={{...S.field,marginBottom:16}}><label style={S.label}>Notes</label><textarea style={{...S.minput,minHeight:60,resize:'vertical'}} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} /></div>

              <div style={S.modalBtns}>
                <button type="button" style={S.cancelBtn} onClick={()=>setShowModal(false)}>Cancel</button>
                <button type="submit" style={S.saveBtn} disabled={saving}>{saving?'Saving...':'Create Bill'}</button>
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
  filterRow:{display:'flex',gap:8,marginBottom:20,flexWrap:'wrap'},
  filterBtn:{padding:'7px 16px',borderRadius:20,cursor:'pointer',fontSize:13,fontWeight:500,transition:'all 0.15s'},
  billsGrid:{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))',gap:16,marginBottom:16},
  billCard:{background:'#0d130d',border:'1px solid #1a2e1a',borderRadius:12,padding:20},
  billTop:{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:10},
  billNo:{fontSize:11,color:'#4a7a4a',fontWeight:600,letterSpacing:1,marginBottom:3},
  billClient:{fontSize:16,fontWeight:700,color:'#e8f5e8'},
  statusBadge:{padding:'4px 12px',borderRadius:20,fontSize:11,fontWeight:700,textTransform:'capitalize'},
  billSummary:{fontSize:12,color:'#4a7a4a',marginBottom:10,lineHeight:1.5,fontStyle:'italic'},
  billAmount:{fontSize:24,fontWeight:800,color:'#10b981',letterSpacing:'-0.5px',marginBottom:6},
  billMeta:{fontSize:12,color:'#4a7a4a',marginBottom:14},
  billActions:{display:'flex',gap:6,flexWrap:'wrap'},
  statusBtn:{padding:'4px 10px',background:'rgba(16,185,129,0.1)',border:'1px solid rgba(16,185,129,0.2)',borderRadius:6,color:'#10b981',fontSize:11,cursor:'pointer',textTransform:'capitalize'},
  center:{color:'#4a7a4a',textAlign:'center',padding:'40px',gridColumn:'1/-1'},
  pagination:{display:'flex',alignItems:'center',justifyContent:'center',gap:16,marginTop:8},
  pgBtn:{padding:'8px 18px',border:'1px solid #1a2e1a',borderRadius:8,background:'#0d130d',color:'#4a7a4a',cursor:'pointer',fontSize:13},
  overlay:{position:'fixed',inset:0,background:'rgba(0,0,0,0.8)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000,padding:20},
  modal:{background:'#0d130d',border:'1px solid #1a2e1a',borderRadius:16,padding:'28px',width:'100%',maxWidth:640,maxHeight:'92vh',overflowY:'auto'},
  modalHeader:{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20},
  modalTitle:{margin:0,fontSize:18,fontWeight:700,color:'#e8f5e8'},
  closeBtn:{background:'none',border:'none',color:'#4a7a4a',fontSize:18,cursor:'pointer'},
  formGrid:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginBottom:16},
  field:{display:'flex',flexDirection:'column',gap:6},
  label:{fontSize:12,fontWeight:600,color:'#4a7a4a'},
  minput:{padding:'10px 12px',background:'#0a100a',border:'1px solid #1a2e1a',borderRadius:8,color:'#e8f5e8',fontSize:14,outline:'none',boxSizing:'border-box'},
  addItemBtn:{padding:'5px 12px',background:'rgba(16,185,129,0.1)',color:'#10b981',border:'1px solid rgba(16,185,129,0.2)',borderRadius:6,fontSize:12,cursor:'pointer'},
  itemRow:{display:'flex',gap:8,alignItems:'center',marginBottom:8},
  removeBtn:{background:'none',border:'none',color:'#4a7a4a',cursor:'pointer',fontSize:16},
  totalsBox:{background:'#0a100a',border:'1px solid #1a2e1a',borderRadius:8,padding:'14px 16px',marginBottom:14},
  totalRow:{display:'flex',justifyContent:'space-between',fontSize:13,color:'#4a7a4a',marginBottom:6},
  aiBillBtn:{width:'100%',padding:'11px',background:'rgba(16,185,129,0.1)',color:'#10b981',border:'1px solid rgba(16,185,129,0.3)',borderRadius:8,fontWeight:600,cursor:'pointer',marginBottom:12,fontSize:14},
  aiInsightBox:{background:'rgba(16,185,129,0.05)',border:'1px solid rgba(16,185,129,0.15)',borderRadius:8,padding:'12px',marginBottom:16,fontSize:13,color:'#a0c8a0',lineHeight:1.6},
  modalBtns:{display:'flex',gap:12,justifyContent:'flex-end'},
  cancelBtn:{padding:'10px 20px',border:'1px solid #1a2e1a',borderRadius:8,background:'transparent',color:'#4a7a4a',cursor:'pointer'},
  saveBtn:{padding:'10px 24px',background:'#10b981',color:'#fff',border:'none',borderRadius:8,fontWeight:600,cursor:'pointer'},
};
