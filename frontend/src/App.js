import React, { useState } from 'react';
import Dashboard from './pages/Dashboard';

export default function App() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--black)' }}>
      {/* Minimal top bar */}
      <header style={{
        borderBottom: '1px solid var(--gray-600)',
        padding: '14px 32px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: 'var(--gray-900)',
      }}>
        {/* Logo - mono font for terminal feel */}
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '15px', fontWeight: 500, letterSpacing: '-0.02em' }}>
          STOCKPULSE
        </span>
        <span style={{ fontSize: '12px', color: 'var(--gray-400)', fontFamily: 'var(--font-mono)' }}>
          AI · GROQ · LLAMA-3.3-70B
        </span>
      </header>

      <main style={{ maxWidth: '1100px', margin: '0 auto', padding: '32px 24px' }}>
        <Dashboard />
      </main>
    </div>
  );
}
