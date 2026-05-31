import React, { useState, useCallback } from 'react';
import axios from 'axios';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadialBarChart, RadialBar, Cell
} from 'recharts';

const API = 'http://localhost:8000/api';

// Popular tickers for quick buttons
const POPULAR = ['AAPL', 'TSLA', 'NVDA', 'MSFT', 'AMZN', 'GOOGL', 'META', 'NFLX'];

// Sentiment se label + shade decide karo (all grey/black palette)
const getSentimentStyle = (s) => ({
  'Bullish':  { color: '#e8e8e8', bg: '#1e1e1e', border: '#3a3a3a', label: '▲ Bullish'  },
  'Bearish':  { color: '#777777', bg: '#131313', border: '#2a2a2a', label: '▼ Bearish'  },
  'Neutral':  { color: '#aaaaaa', bg: '#181818', border: '#303030', label: '— Neutral'  },
  'Positive': { color: '#cccccc', bg: 'transparent', border: 'none', label: '+ Positive' },
  'Negative': { color: '#555555', bg: 'transparent', border: 'none', label: '− Negative' },
}[s] || { color: '#888', bg: 'transparent', border: 'none', label: s });

// Score bar: -100 to 100 → visual width
const ScoreBar = ({ score }) => {
  const pct   = ((score + 100) / 200) * 100;         // Normalize to 0-100%
  const shade = score > 20 ? '#d0d0d0' : score < -20 ? '#3a3a3a' : '#777777';
  return (
    <div style={{ marginTop: '8px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--gray-400)', marginBottom: '6px' }}>
        <span className="mono">-100</span>
        <span className="mono" style={{ color: shade, fontWeight: 500 }}>{score > 0 ? '+' : ''}{score}</span>
        <span className="mono">+100</span>
      </div>
      {/* Track */}
      <div style={{ height: '4px', background: 'var(--gray-700)', borderRadius: '2px', position: 'relative' }}>
        {/* Center line */}
        <div style={{ position: 'absolute', left: '50%', top: '-2px', width: '1px', height: '8px', background: 'var(--gray-500)' }} />
        {/* Fill */}
        <div style={{
          position: 'absolute',
          height: '100%',
          borderRadius: '2px',
          background: shade,
          left:  score >= 0 ? '50%' : `${pct}%`,
          width: `${Math.abs(score) / 2}%`,           // Half the range
        }} />
      </div>
    </div>
  );
};

// Single headline row
const HeadlineRow = ({ item, index }) => {
  const st = getSentimentStyle(item.sentiment);
  return (
    <div style={{
      padding: '14px 0',
      borderBottom: '1px solid var(--gray-700)',
      display: 'grid',
      gridTemplateColumns: '20px 1fr 80px 60px',
      gap: '14px',
      alignItems: 'start',
    }}>
      {/* Index number */}
      <span className="mono" style={{ fontSize: '11px', color: 'var(--gray-400)', paddingTop: '2px' }}>
        {String(index + 1).padStart(2, '0')}
      </span>
      {/* Title + description */}
      <div>
        <a href={item.url} target="_blank" rel="noreferrer"
          style={{ color: 'var(--white)', textDecoration: 'none', fontWeight: 400, fontSize: '13px', lineHeight: 1.5,
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
          onMouseEnter={e => e.target.style.color = '#ccc'}
          onMouseLeave={e => e.target.style.color = 'var(--white)'}
        >
          {item.title}
        </a>
        {item.published && (
          <p style={{ fontSize: '11px', color: 'var(--gray-400)', marginTop: '3px', fontFamily: 'var(--font-mono)' }}>
            {new Date(item.published).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </p>
        )}
      </div>
      {/* Sentiment label */}
      <span style={{ fontSize: '11px', color: st.color, fontFamily: 'var(--font-mono)', paddingTop: '2px' }}>
        {st.label}
      </span>
      {/* Impact */}
      <span style={{ fontSize: '11px', color: 'var(--gray-400)', paddingTop: '2px' }}>
        {item.impact}
      </span>
    </div>
  );
};

export default function Dashboard() {
  const [ticker,   setTicker]   = useState('');
  const [data,     setData]     = useState(null);   // Current analysis result
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const [compared, setCompared] = useState([]);     // Multi-ticker comparison data

  // Single ticker analyze karo
  const analyze = useCallback(async (sym) => {
    const t = (sym || ticker).toUpperCase().trim();
    if (!t) return;
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`${API}/sentiment/${t}`);
      setData(res.data);
      setTicker(t);
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }, [ticker]);

  // Compare 5 popular tickers at once
  const compareAll = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/multi-sentiment?tickers=AAPL,TSLA,NVDA,MSFT,AMZN`);
      setCompared(res.data.comparison);
    } catch (e) {
      setError('Comparison failed');
    } finally {
      setLoading(false);
    }
  };

  const st = data ? getSentimentStyle(data.overall_sentiment) : null;

  // Recharts ke liye comparison data format
  const chartData = compared.map(c => ({
    name:  c.ticker,
    score: c.sentiment_score,
    fill:  c.sentiment_score > 0 ? '#c0c0c0' : '#404040',
  }));

  return (
    <div>
      {/* Search Bar */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <input
          value={ticker}
          onChange={e => setTicker(e.target.value.toUpperCase())}
          onKeyDown={e => e.key === 'Enter' && analyze()}
          placeholder="Enter ticker symbol — AAPL, TSLA, NVDA..."
          style={{
            flex: 1,
            background: 'var(--gray-800)',
            border: '1px solid var(--gray-600)',
            borderRadius: 'var(--radius)',
            padding: '12px 16px',
            color: 'var(--white)',
            fontFamily: 'var(--font-mono)',
            fontSize: '14px',
            outline: 'none',
          }}
        />
        <button onClick={() => analyze()} disabled={loading} style={{
          background: loading ? 'var(--gray-700)' : 'var(--white)',
          color: loading ? 'var(--gray-400)' : 'var(--black)',
          border: 'none', borderRadius: 'var(--radius)',
          padding: '12px 24px', fontFamily: 'var(--font-sans)', fontWeight: 500,
          cursor: loading ? 'not-allowed' : 'pointer', fontSize: '14px',
          transition: 'background 0.15s',
        }}>
          {loading ? 'Analyzing...' : 'Analyze'}
        </button>
      </div>

      {/* Quick Ticker Buttons */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '28px' }}>
        {POPULAR.map(t => (
          <button key={t} onClick={() => analyze(t)} style={{
            background: data?.ticker === t ? 'var(--gray-600)' : 'var(--gray-800)',
            border: '1px solid var(--gray-600)',
            color: data?.ticker === t ? 'var(--white)' : 'var(--gray-200)',
            borderRadius: '4px', padding: '5px 12px',
            fontFamily: 'var(--font-mono)', fontSize: '12px',
            cursor: 'pointer', transition: 'all 0.15s',
          }}>
            {t}
          </button>
        ))}
        {/* Compare button */}
        <button onClick={compareAll} style={{
          background: 'transparent', border: '1px solid var(--gray-600)',
          color: 'var(--gray-400)', borderRadius: '4px', padding: '5px 12px',
          fontFamily: 'var(--font-mono)', fontSize: '12px', cursor: 'pointer', marginLeft: 'auto',
        }}>
          Compare Top 5 ↗
        </button>
      </div>

      {/* Error */}
      {error && (
        <div style={{ background: 'var(--gray-800)', border: '1px solid var(--gray-600)', borderRadius: 'var(--radius)', padding: '14px 16px', marginBottom: '20px', color: 'var(--gray-200)', fontSize: '13px' }}>
          ⚠ {error}
        </div>
      )}

      {/* Comparison Bar Chart */}
      {compared.length > 0 && !data && (
        <div className="card" style={{ marginBottom: '20px' }}>
          <p style={{ fontSize: '11px', color: 'var(--gray-400)', fontFamily: 'var(--font-mono)', marginBottom: '16px', letterSpacing: '0.05em' }}>SENTIMENT COMPARISON</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={chartData} barSize={36}>
              <XAxis dataKey="name" tick={{ fontSize: 12, fontFamily: 'var(--font-mono)', fill: '#888' }} axisLine={false} tickLine={false} />
              <YAxis domain={[-100, 100]} tick={{ fontSize: 11, fontFamily: 'var(--font-mono)', fill: '#555' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: 'var(--gray-800)', border: '1px solid var(--gray-600)', borderRadius: '6px', fontSize: '12px', fontFamily: 'var(--font-mono)' }}
                cursor={{ fill: 'rgba(255,255,255,0.03)' }}
              />
              <Bar dataKey="score" radius={[3, 3, 0, 0]}>
                {chartData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Main Analysis Result */}
      {data && (
        <>
          {/* Top Stats Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '10px', marginBottom: '16px' }}>
            {/* Ticker + Sentiment */}
            <div className="card" style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
                <span className="mono" style={{ fontSize: '28px', fontWeight: 600 }}>{data.ticker}</span>
                <span style={{
                  fontSize: '12px', fontFamily: 'var(--font-mono)',
                  color: st.color, padding: '3px 10px',
                  border: `1px solid ${st.border}`, borderRadius: '4px',
                  background: st.bg,
                }}>
                  {st.label}
                </span>
              </div>
              <ScoreBar score={data.sentiment_score} />
            </div>

            {/* Confidence */}
            <div className="card" style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '11px', color: 'var(--gray-400)', fontFamily: 'var(--font-mono)', marginBottom: '8px' }}>CONFIDENCE</p>
              <p className="mono" style={{ fontSize: '30px', fontWeight: 500 }}>{data.confidence}<span style={{ fontSize: '14px', color: 'var(--gray-400)' }}>%</span></p>
            </div>

            {/* Risk */}
            <div className="card" style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '11px', color: 'var(--gray-400)', fontFamily: 'var(--font-mono)', marginBottom: '8px' }}>RISK LEVEL</p>
              <p className="mono" style={{ fontSize: '18px', fontWeight: 500, color: data.risk_level === 'High' ? '#aaa' : data.risk_level === 'Low' ? '#ddd' : '#888' }}>
                {data.risk_level}
              </p>
            </div>
          </div>

          {/* AI Summary */}
          <div className="card" style={{ marginBottom: '14px' }}>
            <p style={{ fontSize: '11px', color: 'var(--gray-400)', fontFamily: 'var(--font-mono)', marginBottom: '10px', letterSpacing: '0.05em' }}>AI OUTLOOK</p>
            <p style={{ color: 'var(--gray-200)', lineHeight: 1.7, fontSize: '14px' }}>{data.summary}</p>
          </div>

          {/* Key Themes */}
          {data.key_themes?.length > 0 && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
              {data.key_themes.map(t => (
                <span key={t} style={{
                  fontSize: '12px', color: 'var(--gray-200)',
                  background: 'var(--gray-800)', border: '1px solid var(--gray-600)',
                  borderRadius: '4px', padding: '4px 10px', fontFamily: 'var(--font-mono)',
                }}>
                  {t}
                </span>
              ))}
            </div>
          )}

          {/* Headlines Table */}
          <div className="card">
            <div style={{ display: 'grid', gridTemplateColumns: '20px 1fr 80px 60px', gap: '14px', paddingBottom: '10px', borderBottom: '1px solid var(--gray-700)' }}>
              {['#', 'HEADLINE', 'SENTIMENT', 'IMPACT'].map(h => (
                <span key={h} style={{ fontSize: '10px', color: 'var(--gray-400)', fontFamily: 'var(--font-mono)', letterSpacing: '0.08em' }}>{h}</span>
              ))}
            </div>
            {data.headlines?.map((h, i) => (
              <HeadlineRow key={i} item={h} index={i} />
            ))}
            {/* Refresh button */}
            <div style={{ paddingTop: '14px', textAlign: 'right' }}>
              <button onClick={() => analyze(data.ticker)} style={{
                background: 'transparent', border: '1px solid var(--gray-600)',
                color: 'var(--gray-400)', borderRadius: '4px', padding: '6px 14px',
                fontSize: '12px', fontFamily: 'var(--font-mono)', cursor: 'pointer',
              }}>
                Refresh ↺
              </button>
            </div>
          </div>
        </>
      )}

      {/* Empty state */}
      {!data && !loading && compared.length === 0 && (
        <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--gray-400)' }}>
          <p className="mono" style={{ fontSize: '32px', marginBottom: '12px' }}>—</p>
          <p style={{ fontSize: '13px' }}>Enter a ticker above to analyze market sentiment</p>
        </div>
      )}
    </div>
  );
}
