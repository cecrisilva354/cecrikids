import React from 'react';

export const AZUL = '#0B3D91';
export const VERMELHO = '#E30613';
export const AZUL_CLARO = '#E8F0FE';

export function Logo({ size = 'lg' }: { size?: 'lg' | 'sm' }) {
  const letters = ['C', 'E', 'C', 'R', 'I'];
  const big = size === 'lg';
  return (
    <div className="flex flex-col items-center">
      <div className={`flex font-black tracking-tight ${big ? 'text-6xl' : 'text-3xl'}`} style={{ textShadow: '0 3px 0 rgba(0,0,0,0.12)' }}>
        {letters.map((l, i) => (
          <span key={i} style={{ color: i % 2 === 0 ? AZUL : VERMELHO }}>{l}</span>
        ))}
      </div>
      <div className={`font-black text-white rounded-lg ${big ? 'text-3xl px-5 py-1 mt-1 tracking-widest' : 'text-lg px-3 py-0.5 mt-0.5 tracking-widest'}`} style={{ background: AZUL }}>
        KIDS
      </div>
      {big && <p className="mt-2 text-sm font-semibold" style={{ color: AZUL }}>Educação com excelência e carinho</p>}
    </div>
  );
}

export function TopBar({ title, onBack, onExit, showExit = true }: { title: string; onBack?: () => void; onExit?: () => void; showExit?: boolean }) {
  return (
    <div className="sticky top-0 z-10 px-4 pt-4 pb-3" style={{ background: '#fff', borderBottom: `3px solid ${AZUL}` }}>
      <div className="flex items-center justify-between gap-2">
        {onBack ? (
          <button onClick={onBack} className="px-3 py-2 rounded-full font-bold text-sm text-white" style={{ background: AZUL }}>← Voltar</button>
        ) : (
          <span className="w-20" />
        )}
        <h1 className="text-base font-black text-center flex-1" style={{ color: AZUL }}>{title}</h1>
        {showExit && onExit ? (
          <button onClick={onExit} className="px-3 py-2 rounded-full font-bold text-sm text-white" style={{ background: VERMELHO }}>Sair</button>
        ) : (
          <span className="w-16" />
        )}
      </div>
    </div>
  );
}

export function Btn({ children, onClick, color = 'azul', disabled }: { children: React.ReactNode; onClick: () => void; color?: 'azul' | 'vermelho' | 'verde' | 'cinza' | 'branco'; disabled?: boolean }) {
  const bg = color === 'azul' ? AZUL : color === 'vermelho' ? VERMELHO : color === 'verde' ? '#15803D' : color === 'cinza' ? '#64748B' : '#fff';
  const fg = color === 'branco' ? AZUL : '#fff';
  return (
    <button onClick={onClick} disabled={disabled} className="w-full py-3.5 px-4 rounded-2xl font-bold text-base shadow disabled:opacity-50" style={{ background: bg, color: fg, border: color === 'branco' ? `2px solid ${AZUL}` : 'none' }}>
      {children}
    </button>
  );
}

export function Card({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return (
    <div onClick={onClick} className={`bg-white rounded-3xl p-4 shadow ${onClick ? 'cursor-pointer active:scale-[0.98]' : ''}`} style={{ border: '1px solid #E2E8F0' }}>
      {children}
    </div>
  );
}

export function Field({ label, value, onChange, type = 'text', placeholder }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-bold" style={{ color: AZUL }}>{label}</span>
      <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full px-4 py-3 rounded-2xl border-2 border-slate-200 outline-none focus:border-blue-700 text-base bg-white" />
    </label>
  );
}

export function MenuItem({ icon, title, sub, onClick, color = AZUL }: { icon: string; title: string; sub: string; onClick: () => void; color?: string }) {
  return (
    <button onClick={onClick} className="w-full text-left bg-white rounded-2xl p-3 shadow flex items-center gap-3 active:scale-[0.98]" style={{ border: '1px solid #E2E8F0' }}>
      <span className="text-2xl w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: AZUL_CLARO }}>{icon}</span>
      <span className="flex-1 min-w-0">
        <span className="block font-black text-[15px] leading-tight" style={{ color }}>{title}</span>
        <span className="block text-xs text-slate-500 leading-tight">{sub}</span>
      </span>
      <span className="font-black text-xl" style={{ color: AZUL }}>›</span>
    </button>
  );
}
