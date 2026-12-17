// Dependency-free charts (server-renderable)
const rs = (n) => "Rs. " + Number(n).toLocaleString("en-LK", { maximumFractionDigits: 0 });

export function Stat({ label, value, sub, tone }) {
  return (<div className={`rounded-2xl p-5 text-white shadow-md ${tone}`}>
    <div className="text-sm font-medium text-white/85">{label}</div><div className="mt-1 text-3xl font-extrabold">{value}</div>{sub && <div className="mt-1 text-xs text-white/80">{sub}</div>}</div>);
}
export function Card({ title, children }) {
  return <section className="rounded-2xl bg-white p-5 shadow-sm"><h2 className="mb-4 font-semibold text-slate-800">{title}</h2>{children}</section>;
}
export function Columns({ data, color = "bg-gradient-to-t from-sky-600 to-cyan-400" }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (<div className="flex h-44 items-end gap-1">{data.map((d) => (
    <div key={d.full || d.label} className="flex h-full flex-1 flex-col" title={`${d.full || d.label}: ${rs(d.value)}`}>
      <div className="flex flex-1 items-end"><div className={`w-full rounded-t ${color}`} style={{ height: `${d.value ? Math.max(4, (d.value / max) * 100) : 1}%` }} /></div>
      <span className="mt-1 text-center text-[10px] text-slate-500">{d.label}</span></div>))}</div>);
}
const BAR = ["from-blue-600 to-sky-400", "from-violet-600 to-fuchsia-400", "from-emerald-600 to-teal-400", "from-amber-500 to-orange-400", "from-pink-600 to-rose-400"];
export function HBars({ data }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  if (!data.length) return <p className="text-sm text-slate-500">No sales yet.</p>;
  return (<div className="space-y-3">{data.map((d, i) => (<div key={d.label}>
    <div className="flex justify-between text-sm"><span>{d.label}</span><span className="font-semibold">{rs(d.value)}</span></div>
    <div className="mt-1 h-3 rounded-full bg-slate-100"><div className={`h-3 rounded-full bg-gradient-to-r ${BAR[i % BAR.length]}`} style={{ width: `${(d.value / max) * 100}%` }} /></div></div>))}</div>);
}
export function Donut({ parts, center }) {
  const total = parts.reduce((a, p) => a + p.value, 0); let acc = 0;
  const stops = parts.map((p) => { const a = (acc / total) * 100; acc += p.value; return `${p.color} ${a}% ${(acc / total) * 100}%`; }).join(", ");
  return (<div className="flex items-center gap-5">
    <div className="relative h-32 w-32 shrink-0 rounded-full" style={{ background: total ? `conic-gradient(${stops})` : "#e2e8f0" }}>
      <div className="absolute inset-4 grid place-items-center rounded-full bg-white text-center text-xs font-semibold text-slate-700">{center}</div></div>
    <ul className="space-y-1 text-sm">{parts.map((p) => <li key={p.label} className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: p.color }} />{p.label}: <b>{p.fmt ?? p.value}</b></li>)}</ul></div>);
}
