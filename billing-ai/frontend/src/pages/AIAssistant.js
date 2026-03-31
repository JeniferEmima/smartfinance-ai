import React, { useState, useRef, useEffect } from 'react';
import api from '../utils/api';

const SUGGESTIONS = [
  'Where am I spending the most this month?',
  'Give me 3 tips to save money',
  'How much have I spent on food?',
  'Analyze my bill collection rate',
  'How can I reduce my expenses?',
  'What is my biggest expense category?',
];

export default function AIAssistant() {
  const [messages, setMessages] = useState([{
    role:'assistant',
    content:"👋 Hi! I'm **SmartFinance AI** powered by Google Gemini.\n\nI have access to your live expense and billing data. Ask me anything about your finances — spending patterns, savings tips, category analysis, or bill management advice!"
  }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:'smooth' }); }, [messages]);

  const send = async (msg) => {
    if (!msg.trim() || loading) return;
    const userMsg = { role:'user', content: msg.trim() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    try {
      const { data } = await api.post('/ai/chat', {
        message: userMsg.content,
        history: messages.filter(m => m.role !== 'system').slice(-10)
      });
      setMessages(prev => [...prev, { role:'assistant', content: data.reply }]);
    } catch {
      setMessages(prev => [...prev, { role:'assistant', content:'⚠️ AI unavailable. Please check your Gemini API key in backend .env file.' }]);
    } finally { setLoading(false); }
  };

  const handleKey = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } };

  const renderContent = (text) =>
    text.split('\n').map((line, i) => {
      line = line.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#10b981">$1</strong>');
      return <p key={i} style={{margin:'2px 0'}} dangerouslySetInnerHTML={{__html: line || '&nbsp;'}} />;
    });

  return (
    <div style={S.page}>
      <div style={S.header}>
        <div>
          <h2 style={S.heading}>🤖 AI Financial Assistant</h2>
          <p style={S.sub}>Powered by Google Gemini · Live financial data access</p>
        </div>
        <div style={S.liveBadge}>● Live Data</div>
      </div>

      <div style={S.chatWrap}>
        {/* Messages */}
        <div style={S.messages}>
          {messages.map((m, i) => (
            <div key={i} style={{...S.msgWrap, justifyContent: m.role==='user'?'flex-end':'flex-start'}}>
              {m.role==='assistant' && <div style={S.avatar}>🤖</div>}
              <div style={{
                ...S.bubble,
                background: m.role==='user' ? 'rgba(16,185,129,0.15)' : '#0d130d',
                border: m.role==='user' ? '1px solid rgba(16,185,129,0.3)' : '1px solid #1a2e1a',
                borderRadius: m.role==='user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                color: m.role==='user' ? '#a0f0c8' : '#c8e8c8',
              }}>
                {renderContent(m.content)}
              </div>
              {m.role==='user' && <div style={{...S.avatar,background:'rgba(16,185,129,0.1)'}}>👤</div>}
            </div>
          ))}
          {loading && (
            <div style={{...S.msgWrap, justifyContent:'flex-start'}}>
              <div style={S.avatar}>🤖</div>
              <div style={{...S.bubble,background:'#0d130d',border:'1px solid #1a2e1a',borderRadius:'18px 18px 18px 4px'}}>
                <div style={S.typing}>
                  <span style={S.dot1}>●</span><span style={S.dot2}>●</span><span style={S.dot3}>●</span>
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Suggestions */}
        {messages.length <= 1 && (
          <div style={S.suggestions}>
            <p style={S.sugLabel}>Try asking:</p>
            <div style={S.sugGrid}>
              {SUGGESTIONS.map(s => (
                <button key={s} style={S.sugBtn} onClick={() => send(s)}>{s}</button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div style={S.inputArea}>
          <textarea
            style={S.textarea}
            rows={2}
            placeholder="Ask about your expenses, bills, budgets..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
          />
          <button style={{...S.sendBtn, opacity:(!input.trim()||loading)?0.4:1}} onClick={() => send(input)} disabled={!input.trim()||loading}>
            {loading ? '⏳' : '➤'}
          </button>
        </div>
        <p style={S.hint}>Enter to send · Shift+Enter for new line · Powered by Google Gemini</p>
      </div>
    </div>
  );
}

const S = {
  page:{padding:'24px',height:'calc(100vh - 0px)',display:'flex',flexDirection:'column',overflow:'hidden'},
  header:{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:16,flexShrink:0},
  heading:{margin:0,fontSize:22,fontWeight:700,color:'#e8f5e8'},
  sub:{margin:'4px 0 0',fontSize:13,color:'#4a7a4a'},
  liveBadge:{background:'rgba(16,185,129,0.1)',color:'#10b981',padding:'6px 14px',borderRadius:20,fontSize:13,fontWeight:700,border:'1px solid rgba(16,185,129,0.2)'},
  chatWrap:{flex:1,background:'#0d130d',border:'1px solid #1a2e1a',borderRadius:16,display:'flex',flexDirection:'column',overflow:'hidden'},
  messages:{flex:1,overflowY:'auto',padding:'20px',display:'flex',flexDirection:'column',gap:16},
  msgWrap:{display:'flex',alignItems:'flex-end',gap:10},
  avatar:{width:34,height:34,borderRadius:'50%',background:'rgba(16,185,129,0.1)',border:'1px solid rgba(16,185,129,0.2)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:16,flexShrink:0},
  bubble:{padding:'12px 16px',maxWidth:'75%',fontSize:14,lineHeight:1.7},
  typing:{display:'flex',gap:4,alignItems:'center',padding:'4px 0'},
  dot1:{color:'#10b981',animation:'pulse 1.2s 0s infinite'},
  dot2:{color:'#10b981',animation:'pulse 1.2s 0.2s infinite'},
  dot3:{color:'#10b981',animation:'pulse 1.2s 0.4s infinite'},
  suggestions:{padding:'0 20px 16px'},
  sugLabel:{fontSize:12,color:'#4a7a4a',marginBottom:8,fontWeight:600,letterSpacing:0.5},
  sugGrid:{display:'flex',flexWrap:'wrap',gap:8},
  sugBtn:{padding:'8px 14px',background:'rgba(16,185,129,0.06)',border:'1px solid rgba(16,185,129,0.15)',borderRadius:20,fontSize:13,color:'#10b981',cursor:'pointer',fontWeight:500},
  inputArea:{padding:'12px 16px',borderTop:'1px solid #1a2e1a',display:'flex',gap:10,alignItems:'flex-end'},
  textarea:{flex:1,padding:'10px 14px',background:'#0a100a',border:'1px solid #1a2e1a',borderRadius:12,color:'#e8f5e8',fontSize:14,resize:'none',fontFamily:'inherit',outline:'none'},
  sendBtn:{width:46,height:46,borderRadius:12,background:'#10b981',color:'#fff',border:'none',fontSize:20,cursor:'pointer',flexShrink:0},
  hint:{textAlign:'center',fontSize:11,color:'#2a4a2a',margin:'4px 0 8px'},
};
