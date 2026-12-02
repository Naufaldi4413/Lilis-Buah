const nice = (v) => { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
const idr = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const short = (v) => (v >= 1e6 ? +(v / 1e6).toFixed(1) + 'jt' : v >= 1e3 ? +(v / 1e3).toFixed(1) + 'rb' : String(v));

// Grafik area: data = [{label, v}]
export function AreaChart({ data, color = '#2E7D32' }) {
  const W = 760, H = 300, L = 54, R = 16, T = 14, B = 32, iw = W - L - R, ih = H - T - B;
  const max = nice(Math.max(...data.map((d) => d.v), 1));
  const x = (i) => L + (data.length === 1 ? iw / 2 : (i * iw) / (data.length - 1));
  const y = (v) => T + ih - (v / max) * ih;
  const pts = data.map((d, i) => [x(i), y(d.v)]);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = line + ` L${x(data.length - 1)} ${T + ih} L${x(0)} ${T + ih} Z`;
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);
  return (<svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Grafik penjualan">
    <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".28" /><stop offset="1" stopColor={color} stopOpacity=".02" /></linearGradient></defs>
    {ticks.map((t) => (<g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#E7DEC3" strokeDasharray={t ? '3 4' : ''} /><text x={L - 10} y={y(t) + 4} fontSize="11" textAnchor="end" fill="#5d6b5e">{short(t)}</text></g>))}
    {data.map((d, i) => (<g key={i}><line x1={x(i)} x2={x(i)} y1={T} y2={T + ih} stroke="#F1EBD8" /><text x={x(i)} y={H - 10} fontSize="11" textAnchor="middle" fill="#5d6b5e">{d.label}</text></g>))}
    <path d={area} fill="url(#ag)" /><path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
    {pts.map((p, i) => (<circle key={i} cx={p[0]} cy={p[1]} r="4" fill="#fff" stroke={color} strokeWidth="2.2"><title>{`${data[i].label}: Rp ${idr(data[i].v)}`}</title></circle>))}
  </svg>);
}

// Batang bertumpuk: data = [{label, a, b}]  (a = bawah, b = atas)
export function StackedBars({ data, ca = '#2E7D32', cb = '#FFB74D' }) {
  const W = 420, H = 300, L = 34, R = 8, T = 14, B = 32, iw = W - L - R, ih = H - T - B;
  const max = nice(Math.max(...data.map((d) => d.a + d.b), 1));
  const step = iw / data.length, bw = Math.min(26, step * 0.5);
  const y = (v) => T + ih - (v / max) * ih;
  const ticks = [0, 1, 2, 3, 4].map((i) => Math.round((max / 4) * i * 10) / 10);
  return (<svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Grafik pesanan">
    {ticks.map((t) => (<g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#E7DEC3" strokeDasharray={t ? '3 4' : ''} /><text x={L - 8} y={y(t) + 4} fontSize="11" textAnchor="end" fill="#5d6b5e">{t}</text></g>))}
    {data.map((d, i) => { const cx = L + step * i + step / 2; return (<g key={i}>
      <rect x={cx - bw / 2} y={y(d.a)} width={bw} height={T + ih - y(d.a)} fill={ca} rx="3"><title>{`${d.label}: ${d.a} selesai`}</title></rect>
      {d.b > 0 && <rect x={cx - bw / 2} y={y(d.a + d.b)} width={bw} height={y(d.a) - y(d.a + d.b)} fill={cb} rx="3"><title>{`${d.label}: ${d.b} dalam proses`}</title></rect>}
      <text x={cx} y={H - 10} fontSize="11" textAnchor="middle" fill="#5d6b5e">{d.label}</text></g>); })}
  </svg>);
}
