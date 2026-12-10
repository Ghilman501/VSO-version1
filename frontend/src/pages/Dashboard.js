import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import {
  Upload, Download, Sparkle, ChartLine, Cpu, Target, Crosshair, Database,
  Anchor, Export, MagnifyingGlass, Gear, Share, ChatCircle
} from '@phosphor-icons/react';

import { toast } from 'sonner';
import UpgradeProModal from '@/components/UpgradeProModal';


const SIDEBAR_MODULES = [
  { id: 'ai', label: 'AI', icon: Sparkle, route: '/ai-query' },
  { id: 'data', label: 'Streams', icon: ChartLine, route: '/streams' },
  { id: 'model', label: 'Model', icon: Cpu, route: null },
  { id: 'stab', label: 'Stabilize', icon: Target, route: '/stabilize' },
  { id: 'track', label: 'Tracking', icon: Crosshair, route: null },
  { id: 'telem', label: 'Telemetry', icon: Database, route: null },
  { id: 'analysis', label: 'Analysis', icon: Anchor, route: '/analysis' },
  { id: 'export', label: 'Export', icon: Export, route: null },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, logout, runPipelineWithQuota } = useAuth();
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState('manual');
  const [videoFile, setVideoFile] = useState(null);
  const [videoId, setVideoId] = useState(null);
  const [showTelemetry, setShowTelemetry] = useState(false);
  const [telemetryData, setTelemetryData] = useState(null);
  const [chartData, setChartData] = useState(null);
  const [confidenceThreshold, setConfidenceThreshold] = useState([0.7]);
  const [iouThreshold, setIouThreshold] = useState([0.5]);
  const [disStrength, setDisStrength] = useState([0.8]);
  const [kalmanEnabled, setKalmanEnabled] = useState(true);
  const [opticalFlowEnabled, setOpticalFlowEnabled] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [activeModule, setActiveModule] = useState('ai');
  const [frameRange, setFrameRange] = useState([0, 600]);
  const [currentFrame, setCurrentFrame] = useState(120);

  const mockTelemetry = useMemo(() => {
    return {
      frame_drop_rate: 3.2,
    };
  }, []);


  const mockCharts = useMemo(() => {
    const jitter_data = Array.from({ length: 40 }).map((_, i) => {
      const frame = i * 15;
      const before = 1.5 + Math.sin(i / 4) * 1.2 + (i % 7) * 0.08;
      const after = 0.7 + Math.cos(i / 5) * 0.6 + (i % 9) * 0.05;
      return { frame, before: Number(before.toFixed(2)), after: Number(after.toFixed(2)) };
    });

    const classes = ['Person', 'Vehicle', 'Drone', 'Object'];
    const detection_data = classes.map((c, idx) => ({
      class: c,
      count: [42, 19, 11, 27][idx] ?? 0,
    }));

    return { jitter_data, detection_data };
  }, []);

  const handleVideoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const quota = await runPipelineWithQuota({
        file,
        algorithm: kalmanEnabled ? 'kalman' : opticalFlowEnabled ? 'optical_flow' : 'dis',
        strength: disStrength[0],
        confidence_threshold: confidenceThreshold[0],
        iou_threshold: iouThreshold[0],
      });

      if (!quota.allowed) {
        setUpgradeReason('limit');
        setShowUpgradeModal(true);
        toast.error(quota.message || 'Free trial limit reached (5/5). Upgrade to Pro!');
        e.target.value = '';
        return;
      }

      setVideoFile(file);
      setProcessing(true);

      const fakeId = `local_${Date.now()}`;
      setVideoId(fakeId);

      const updatedUser = quota.user;
      if (updatedUser?.plan_type === 'pro') {
        toast.success('Video uploaded — Pro Unlimited pipeline started');
      } else {
        const used = updatedUser?.videos_used ?? 0;
        const limit = updatedUser?.free_video_limit ?? 5;
        toast.success(`Video uploaded — Free Trial (${used}/${limit} used)`);
      }
      setTimeout(() => setProcessing(false), 1200);
    } catch {
      toast.error('Failed to start pipeline');
    }
  };

  const loadTelemetryData = async () => {
    if (!videoId) {
      toast.error('Upload a video first to see telemetry');
      return;
    }

    setTelemetryData(mockTelemetry);
    setChartData(mockCharts);
    setShowTelemetry(true);
  };

  const handleModuleClick = (mod) => {
    setActiveModule(mod.id);
    if (mod.id === 'telem') {
      loadTelemetryData();
      return;
    }
    if (mod.route) {
      navigate(mod.route + (videoId ? `?video=${videoId}` : ''));
    }
  };

  return (
    <div className="min-h-screen dark-workspace flex" style={{ backgroundColor: '#0E0E0E', fontFamily: 'Inter, sans-serif' }}>
      {/* Sidebar */}
      <aside className="w-24 border-r border-white/5 flex flex-col items-center py-5 gap-1 sticky top-0 h-screen" style={{ backgroundColor: '#0A0A0A' }}>
        <div className="w-9 h-9 rounded-lg fluid-gradient-static mb-4" data-testid="sidebar-logo" />
        {SIDEBAR_MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <button
              key={mod.id}
              data-testid={`sidebar-${mod.id}`}
              onClick={() => handleModuleClick(mod)}
              className={`w-full flex flex-col items-center gap-1.5 py-3 transition-colors ${
                activeModule === mod.id ? 'text-white' : 'text-white/50 hover:text-white/90'
              }`}
            >
              <div className={`p-2 rounded-lg transition-colors ${activeModule === mod.id ? 'bg-white/10' : ''}`}>
                <Icon size={22} weight={activeModule === mod.id ? 'fill' : 'regular'} />
              </div>
              <span className="text-[11px] font-medium">{mod.label}</span>
            </button>
          );
        })}
        <button
          data-testid="sidebar-search"
          className="mt-auto p-2 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors"
          title="Search"
        >
          <MagnifyingGlass size={20} weight="bold" />
        </button>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="border-b border-white/5 px-6 py-3 flex items-center justify-between" style={{ backgroundColor: '#0A0A0A' }}>
          <div className="flex items-center gap-4">
            <button className="text-white/60 hover:text-white text-sm flex items-center gap-1.5">
              <span className="text-white/40">New Folder</span>
              <span className="text-white/30">›</span>
              <span className="text-white" data-testid="dashboard-video-name">
                {videoFile ? videoFile.name : 'Untitled Mission'}
              </span>
            </button>
            <span className="text-xs text-white/40 font-mono">
              {processing ? '· Processing 30 FPS' : '· Ready'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {user?.plan_type === 'pro' ? (
              <span
                data-testid="plan-status-badge"
                className="px-3 py-1.5 rounded-full text-xs font-mono font-semibold text-white"
                style={{ background: 'linear-gradient(135deg, #FF1A8C 0%, #FF4500 100%)' }}
              >
                Pro Plan: Unlimited
              </span>
            ) : (
              <button
                type="button"
                data-testid="plan-status-badge"
                onClick={() => {
                  setUpgradeReason((user?.videos_used ?? 0) >= (user?.free_video_limit ?? 5) ? 'limit' : 'manual');
                  setShowUpgradeModal(true);
                }}
                className="px-3 py-1.5 rounded-full text-xs font-mono font-semibold border border-white/15 bg-white/5 text-white/90 hover:border-[#FF2E63] transition-colors"
                title="Click to upgrade to Pro"
              >
                Free Trial: {user?.videos_used ?? 0}/{user?.free_video_limit ?? 5} videos used
              </button>
            )}
            <span className="text-xs text-white/40 hidden sm:inline">Last edited 3 minutes ago</span>
            <button data-testid="header-chat-btn" className="p-2 text-white/60 hover:text-white transition-colors">
              <ChatCircle size={18} weight="regular" />
            </button>
            <button data-testid="header-settings-btn" className="p-2 text-white/60 hover:text-white transition-colors">
              <Gear size={18} weight="regular" />
            </button>
            <Button data-testid="header-share-btn" variant="ghost" className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg gap-1.5">
              <Share size={16} weight="bold" />
              Share
            </Button>
            <Button
              data-testid="export-data-button"
              className="rounded-lg text-white font-semibold pill-lift"
              style={{
                background: 'linear-gradient(135deg, #FF1A8C 0%, #FF4500 100%)',
              }}
            >
              <Download size={16} weight="bold" className="mr-2" />
              Export Project
            </Button>
            <button
              data-testid="logout-button"
              onClick={logout}
              className="ml-1 w-9 h-9 rounded-full bg-gradient-to-br from-[#FF1A8C] to-[#FF4500] text-white text-xs font-bold flex items-center justify-center"
              title="Logout"
            >
              {(user?.name || 'U').slice(0,1).toUpperCase()}
            </button>
          </div>
        </header>

        {/* Workspace */}
        <div className="flex-1 flex">
          {/* Video Player Area */}
          <main className="flex-1 p-6 flex flex-col">
            <div className="relative flex-1 rounded-2xl overflow-hidden border border-white/5 bg-black flex items-center justify-center" data-testid="video-workspace">
              {!videoFile ? (
                <div className="flex flex-col lg:flex-row items-center gap-12 p-12">
                  <div className="text-center lg:text-left max-w-xs">
                    <div className="text-xs font-mono tracking-widest text-[#FF2E63] mb-2">// READY</div>
                    <h2 className="text-2xl font-bold text-white">Start with a mission video</h2>
                    <p className="text-white/50 text-sm mt-2">Or paste a video URL to begin analysis</p>
                    <div className="flex gap-2 mt-5 flex-wrap">
                      {['21:9', '16:9', '1:1', '4:5', '9:16'].map(r => (
                        <button key={r} className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 text-xs font-mono transition-colors">
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleVideoUpload}
                      className="hidden"
                      data-testid="video-upload-input"
                    />
                    <div className="w-80 h-56 rounded-2xl border-2 border-dashed border-white/15 hover:border-[#FF2E63] flex flex-col items-center justify-center gap-3 transition-colors">
                      <Upload size={32} weight="bold" className="text-white" />
                      <div className="text-white font-bold">Click to upload</div>
                      <div className="text-white/40 text-sm">or, drag and drop a file here</div>
                    </div>
                  </label>
                </div>
              ) : (
                <div className="relative w-full h-full">
                  <img
                    src="https://images.pexels.com/photos/24244227/pexels-photo-24244227.jpeg"
                    alt="Mission Footage"
                    className="w-full h-full object-cover"
                  />
                  {processing && (
                    <>
                      {/* Active Bounding Box */}
                      <div
                        className="absolute top-[28%] left-[34%] w-48 h-48 border-2 border-[#FF2E63]"
                        style={{ boxShadow: '0 0 25px rgba(255,46,99,0.7)' }}
                        data-testid="tracking-bounding-box"
                      >
                        <div className="absolute -top-8 left-0 text-white text-xs font-mono font-bold backdrop-blur-md bg-[#FF2E63] px-3 py-1 rounded">
                          Target [ID_01] — 94%
                        </div>
                      </div>
                      {/* Secondary detection */}
                      <div
                        className="absolute top-[55%] left-[60%] w-24 h-24 border-2 border-[#FF6A2C]"
                        style={{ boxShadow: '0 0 18px rgba(255,106,44,0.6)' }}
                      >
                        <div className="absolute -top-7 left-0 text-white text-[10px] font-mono font-bold backdrop-blur-md bg-[#FF6A2C] px-2 py-0.5 rounded">
                          [ID_02] — 87%
                        </div>
                      </div>
                      {/* Stabilization Grid */}
                      <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ opacity: 0.15 }}>
                        <defs>
                          <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
                            <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#FF2E63" strokeWidth="0.5" />
                          </pattern>
                        </defs>
                        <rect width="100%" height="100%" fill="url(#grid)" />
                      </svg>
                      {/* Telemetry HUD overlays */}
                      <div className="absolute bottom-4 left-4 backdrop-blur-md bg-black/70 px-4 py-3 rounded-lg text-white font-mono text-xs space-y-1 border border-white/10">
                        <div className="text-[#FF6A2C] font-bold">FRAME DROP 3.2%</div>
                      </div>

                      <div className="absolute top-4 right-4 backdrop-blur-md bg-black/70 px-3 py-2 rounded-lg text-white font-mono text-xs border border-white/10 flex items-center gap-2">
                        <span className="inline-block w-2 h-2 rounded-full bg-[#FF2E63] animate-pulse" />
                        REC · 30 FPS
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Frame Range Timeline */}
            {videoFile && (
              <div className="mt-4 rounded-2xl border border-white/5 p-4" style={{ backgroundColor: '#0A0A0A' }} data-testid="dashboard-timeline">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="text-xs font-mono tracking-widest text-[#FF2E63]">// FRAMES</div>
                    <div className="text-white text-sm font-bold">
                      <span className="font-mono text-[#FF6A2C]">{frameRange[0]}</span>
                      <span className="text-white/40 mx-2">→</span>
                      <span className="font-mono text-[#FF6A2C]">{frameRange[1]}</span>
                      <span className="text-white/40 ml-3 font-normal">({frameRange[1] - frameRange[0]} frames selected)</span>
                    </div>
                  </div>
                  <button
                    data-testid="open-analysis-button"
                    onClick={() => navigate('/analysis' + (videoId ? `?video=${videoId}` : ''))}
                    className="text-xs font-medium text-white/70 hover:text-white px-3 py-1.5 rounded-lg border border-white/10 hover:border-[#FF2E63]/40 transition-colors"
                  >
                    Analyze Outcome →
                  </button>
                </div>
                <div className="relative pt-1 pb-1">
                  <Slider
                    data-testid="dashboard-frame-range"
                    value={frameRange}
                    onValueChange={setFrameRange}
                    min={0}
                    max={600}
                    step={1}
                    minStepsBetweenThumbs={10}
                  />
                  <div
                    className="absolute top-1 -translate-x-1/2 pointer-events-none"
                    style={{ left: `${(currentFrame / 600) * 100}%` }}
                  >
                    <div className="w-0.5 h-5 bg-white" />
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-[10px] font-mono text-white/40">
                  <span>0</span><span>150</span><span>300</span><span>450</span><span>600</span>
                </div>
              </div>
            )}
          </main>

          {/* Controls Panel */}
          <aside className="w-80 border-l border-white/5 p-6 space-y-7 overflow-y-auto" style={{ backgroundColor: '#0A0A0A' }}>
            <div data-testid="stabilization-controls">
              <div className="text-xs font-mono tracking-widest text-[#FF2E63] mb-1">// MODULE</div>
              <h3 className="text-white font-bold text-base mb-4">Stabilization Algorithm</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-white/70 text-sm">Kalman Filter</label>
                  <Switch data-testid="toggle-kalman-filter" checked={kalmanEnabled} onCheckedChange={setKalmanEnabled} />
                </div>
                <div className="flex items-center justify-between">
                  <label className="text-white/70 text-sm">Optical Flow</label>
                  <Switch data-testid="toggle-optical-flow" checked={opticalFlowEnabled} onCheckedChange={setOpticalFlowEnabled} />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-white/70 text-sm">DIS Strength</label>
                    <span className="text-[#FF6A2C] text-sm font-mono">{disStrength[0].toFixed(2)}</span>
                  </div>
                  <Slider
                    data-testid="dis-strength-slider"
                    value={disStrength}
                    onValueChange={setDisStrength}
                    min={0}
                    max={1}
                    step={0.05}
                  />
                </div>
              </div>
            </div>

            <div className="h-px bg-white/5" />

            <div data-testid="detection-controls">
              <div className="text-xs font-mono tracking-widest text-[#FF6A2C] mb-1">// MODULE</div>
              <h3 className="text-white font-bold text-base mb-4">Object Detection (YOLOv8)</h3>
              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-white/70 text-sm">Confidence</label>
                    <span className="text-[#FF2E63] text-sm font-mono">{confidenceThreshold[0].toFixed(2)}</span>
                  </div>
                  <Slider
                    data-testid="confidence-threshold-slider"
                    value={confidenceThreshold}
                    onValueChange={setConfidenceThreshold}
                    min={0} max={1} step={0.05}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-white/70 text-sm">IoU Threshold</label>
                    <span className="text-[#FF2E63] text-sm font-mono">{iouThreshold[0].toFixed(2)}</span>
                  </div>
                  <Slider
                    data-testid="iou-threshold-slider"
                    value={iouThreshold}
                    onValueChange={setIouThreshold}
                    min={0} max={1} step={0.05}
                  />
                </div>
                <div className="p-3 rounded-lg bg-white/5">
                  <div className="text-white/40 text-xs font-mono tracking-widest">CLASS</div>
                  <div className="text-white text-sm font-mono mt-1">Person</div>
                </div>
              </div>
            </div>

            <div className="h-px bg-white/5" />

            <button
              data-testid="open-telemetry-btn"
              onClick={loadTelemetryData}
              className="w-full rounded-xl text-white font-semibold py-3 transition-all pill-lift"
              style={{ background: 'linear-gradient(135deg, #FF1A8C 0%, #FF4500 100%)' }}
            >
              View Telemetry & Analytics
            </button>
          </aside>
        </div>
      </div>

      {/* Telemetry Modal */}
      <Dialog open={showTelemetry} onOpenChange={setShowTelemetry}>
        <DialogContent
          className="max-w-5xl border-none p-0 bg-transparent shadow-none"
          data-testid="telemetry-modal"
        >
          <div className="rounded-3xl border border-white/10 p-8" style={{ background: 'rgba(14,14,14,0.92)', backdropFilter: 'blur(24px)', boxShadow: '0 0 60px rgba(255,46,99,0.25)' }}>
            <DialogHeader className="text-left">
              <div className="text-xs font-mono tracking-widest text-[#FF2E63] mb-1">// ANALYTICS</div>
              <DialogTitle className="text-white text-3xl font-black tracking-tight">
                Flight Telemetry & <span className="display-italic text-[#FF6A2C]">Model</span> Performance
              </DialogTitle>
              <DialogDescription className="text-white/60 mt-1">
                Real-time analytics from the latest mission frame buffer.
              </DialogDescription>
            </DialogHeader>

            {telemetryData && chartData && (
              <div className="mt-6 space-y-6">
                {/* Telemetry Grid */}
                <div className="flex items-center justify-center">
                  <div className="w-full max-w-md p-6 rounded-2xl border border-white/10 bg-white/[0.02]">
                    <div className="text-xs tracking-widest font-mono text-center" style={{ color: '#FF6A2C' }}>FRAME DROP</div>
                    <div className="text-white text-4xl font-bold mt-2 font-mono text-center">{telemetryData.frame_drop_rate}%</div>
                  </div>
                </div>


                {/* Charts */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="p-5 rounded-xl border border-white/10 bg-white/[0.02]">
                    <div className="text-xs font-mono tracking-widest text-[#FF2E63] mb-1">// JITTER</div>
                    <h4 className="text-white font-bold mb-3">Frame Displacement (px)</h4>
                    <ResponsiveContainer width="100%" height={200}>
                      <LineChart data={chartData.jitter_data}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                        <XAxis dataKey="frame" stroke="#888" style={{ fontSize: '11px' }} />
                        <YAxis stroke="#888" style={{ fontSize: '11px' }} />
                        <Tooltip contentStyle={{ backgroundColor: '#1A1A1A', border: '1px solid #FF2E63', borderRadius: 8 }} />
                        <Legend />
                        <Line type="monotone" dataKey="before" stroke="#FF1A8C" strokeWidth={2} name="Before" dot={false} />
                        <Line type="monotone" dataKey="after" stroke="#FF6A2C" strokeWidth={2} name="After" dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="p-5 rounded-xl border border-white/10 bg-white/[0.02]">
                    <div className="text-xs font-mono tracking-widest text-[#FF6A2C] mb-1">// DETECTIONS</div>
                    <h4 className="text-white font-bold mb-3">YOLOv8 Class Counts</h4>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={chartData.detection_data}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                        <XAxis dataKey="class" stroke="#888" style={{ fontSize: '11px' }} />
                        <YAxis stroke="#888" style={{ fontSize: '11px' }} />
                        <Tooltip contentStyle={{ backgroundColor: '#1A1A1A', border: '1px solid #FF4500', borderRadius: 8 }} />
                        <Bar dataKey="count" fill="#FF4500" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <UpgradeProModal
        open={showUpgradeModal}
        onOpenChange={setShowUpgradeModal}
        reason={upgradeReason}
      />
    </div>
  );
}
