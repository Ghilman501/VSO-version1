import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { ArrowLeft, TrendUp, Cube, Clock, Anchor } from '@phosphor-icons/react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api/v1`;

export default function Analysis() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const videoId = params.get('video') || 'demo';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalysis();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);


  const loadAnalysis = async () => {

    try {
      const { data } = await axios.get(`${API}/analysis/${videoId}`, { withCredentials: true });
      setData(data);
    } catch (_) {
      toast.error('Failed to load analysis');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="w-full px-8 lg:px-12 py-5 flex items-center justify-between bg-white sticky top-0 z-50 border-b border-black/5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md fluid-gradient-static" />
          <span className="text-xl font-black tracking-tight text-black">VSO</span>
        </div>
        <Button
          data-testid="back-button"
          onClick={() => navigate('/dashboard')}
          variant="ghost"
          className="rounded-full text-black hover:bg-black/5"
        >
          <ArrowLeft size={18} weight="bold" className="mr-2" />
          Back to Workspace
        </Button>
      </header>

      {/* Hero */}
      <section className="px-4 sm:px-6 lg:px-8 pt-6">
        <div className="relative rounded-[36px] overflow-hidden fluid-gradient px-8 sm:px-14 lg:px-20 py-14 lg:py-20">
          <div className="relative z-10 max-w-5xl mx-auto text-center">
            <div className="text-xs font-bold tracking-[0.2em] text-white/90 mb-4 inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-yellow-300 inline-block" />
              OUTCOME ANALYSIS
            </div>
            <h1 className="text-white font-black tracking-tight leading-[0.95]" style={{ fontSize: 'clamp(2.2rem, 6vw, 5rem)' }} data-testid="analysis-title">
              Mission <span className="display-italic">insights</span>
            </h1>
            <p className="mt-6 text-white/95 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
              Compare stabilization performance before and after processing across your entire video timeline.
            </p>
          </div>
        </div>
      </section>

      {loading || !data ? (
        <div className="py-24 text-center text-black/50">Loading analysis…</div>
      ) : (
        <>
          {/* Summary Stats */}
          <section className="px-4 sm:px-6 lg:px-8 mt-10">
            <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4" data-testid="summary-grid">
              {[
                { label: 'Jitter Reduction', value: `${data.summary.jitter_reduction_pct}%`, icon: TrendUp, color: '#FF1A8C' },
                { label: 'Frames Processed', value: data.summary.frames_processed.toLocaleString(), icon: Cube, color: '#FF2E63' },
                { label: 'Processing Time', value: `${data.summary.processing_time_s}s`, icon: Clock, color: '#FF4500' },
                { label: 'Anchors Set', value: data.summary.anchors_set, icon: Anchor, color: '#FF6A2C' },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <div key={m.label} className="rounded-2xl border border-black/10 p-5 hover:border-[#FF2E63]/30 transition-colors">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-xs font-mono tracking-widest" style={{ color: m.color }}>{m.label.toUpperCase()}</div>
                        <div className="text-3xl font-black text-black mt-2 font-mono">{m.value}</div>
                      </div>
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${m.color}15` }}>
                        <Icon size={18} weight="bold" color={m.color} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Charts */}
          <section className="px-4 sm:px-6 lg:px-8 mt-8 mb-12">
            <div className="max-w-6xl mx-auto space-y-5">
              {/* Jitter Timeline */}
              <div className="rounded-2xl border border-black/10 p-6 bg-white" data-testid="jitter-chart">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-xs font-mono tracking-widest text-[#FF2E63]">// TIMELINE</div>
                    <h3 className="text-xl font-bold text-black mt-1">Frame Jitter (px) — Before vs After</h3>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-medium">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: '#FF1A8C' }} />
                      <span className="text-black/60">Before</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: '#FF6A2C' }} />
                      <span className="text-black/60">After</span>
                    </div>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={data.timeline}>
                    <defs>
                      <linearGradient id="beforeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FF1A8C" stopOpacity={0.4}/>
                        <stop offset="100%" stopColor="#FF1A8C" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="afterGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FF6A2C" stopOpacity={0.4}/>
                        <stop offset="100%" stopColor="#FF6A2C" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
                    <XAxis dataKey="frame" stroke="#888" style={{ fontSize: '11px' }} />
                    <YAxis stroke="#888" style={{ fontSize: '11px' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #FF2E63', borderRadius: 12 }} />
                    <Area type="monotone" dataKey="jitter_before" stroke="#FF1A8C" strokeWidth={2} fill="url(#beforeGrad)" name="Before" />
                    <Area type="monotone" dataKey="jitter_after" stroke="#FF6A2C" strokeWidth={2} fill="url(#afterGrad)" name="After" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Two-column charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Detection Quality */}
                <div className="rounded-2xl border border-black/10 p-6 bg-white" data-testid="quality-chart">
                  <div className="text-xs font-mono tracking-widest text-[#FF6A2C]">// QUALITY</div>
                  <h3 className="text-lg font-bold text-black mt-1 mb-4">Detection Quality Metrics</h3>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={data.detection_quality}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
                      <XAxis dataKey="metric" stroke="#888" style={{ fontSize: '11px' }} />
                      <YAxis stroke="#888" style={{ fontSize: '11px' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #FF4500', borderRadius: 12 }} />
                      <Legend />
                      <Bar dataKey="before" fill="#FF1A8C" radius={[6,6,0,0]} name="Before" />
                      <Bar dataKey="after" fill="#FF4500" radius={[6,6,0,0]} name="After" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Radar */}
                <div className="rounded-2xl border border-black/10 p-6 bg-white" data-testid="radar-chart">
                  <div className="text-xs font-mono tracking-widest text-[#FF2E63]">// PERFORMANCE</div>
                  <h3 className="text-lg font-bold text-black mt-1 mb-4">Overall Performance Profile</h3>
                  <ResponsiveContainer width="100%" height={240}>
                    <RadarChart data={data.radar}>
                      <PolarGrid stroke="rgba(0,0,0,0.1)" />
                      <PolarAngleAxis dataKey="metric" tick={{ fill: '#555', fontSize: 11 }} />
                      <PolarRadiusAxis stroke="rgba(0,0,0,0.1)" tick={{ fill: '#888', fontSize: 10 }} />
                      <Radar name="Before" dataKey="before" stroke="#FF1A8C" fill="#FF1A8C" fillOpacity={0.3} />
                      <Radar name="After" dataKey="after" stroke="#FF6A2C" fill="#FF6A2C" fillOpacity={0.4} />
                      <Legend />
                      <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #FF2E63', borderRadius: 12 }} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Displacement Line Chart */}
              <div className="rounded-2xl border border-black/10 p-6 bg-white" data-testid="displacement-chart">
                <div className="text-xs font-mono tracking-widest text-[#FF4500]">// MOTION</div>
                <h3 className="text-xl font-bold text-black mt-1 mb-4">Frame Displacement Over Time</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={data.timeline}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
                    <XAxis dataKey="frame" stroke="#888" style={{ fontSize: '11px' }} />
                    <YAxis stroke="#888" style={{ fontSize: '11px' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #FF2E63', borderRadius: 12 }} />
                    <Legend />
                    <Line type="monotone" dataKey="displacement_before" stroke="#FF1A8C" strokeWidth={2.5} dot={false} name="Before Stabilization" />
                    <Line type="monotone" dataKey="displacement_after" stroke="#FF6A2C" strokeWidth={2.5} dot={false} name="After Stabilization" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
