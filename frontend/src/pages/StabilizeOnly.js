import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { ArrowLeft, Play, FastForward, Rewind, Pause, Target, FlagBanner, ArrowsClockwise } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import UpgradeProModal from '@/components/UpgradeProModal';

const API = `${process.env.REACT_APP_BACKEND_URL}/api/v1`;
const ALGORITHMS = [
  { id: 'kalman', label: 'Kalman Filter', desc: 'Predictive motion smoothing' },
  { id: 'optical_flow', label: 'Optical Flow', desc: 'Pixel-level frame alignment' },
  { id: 'dis', label: 'Digital Image Stab.', desc: 'Real-time DIS pipeline' },
];

const TOTAL_FRAMES = 600;

export default function StabilizeOnly() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const videoId = params.get('video');
  const { runPipelineWithQuota } = useAuth();
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const [algorithm, setAlgorithm] = useState('kalman');
  const [strength, setStrength] = useState([0.8]);
  const [frameRange, setFrameRange] = useState([60, 420]);
  const [currentFrame, setCurrentFrame] = useState(60);
  const [playing, setPlaying] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [keyframes, setKeyframes] = useState([100, 250, 380]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setCurrentFrame((f) => {
        if (f >= frameRange[1]) { setPlaying(false); return frameRange[1]; }
        return f + 2;
      });
    }, 60);
    return () => clearInterval(id);
  }, [playing, frameRange]);

  useEffect(() => {
    if (!processing) return;
    const id = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) { setProcessing(false); toast.success('Stabilization complete'); return 100; }
        return p + 4;
      });
    }, 180);
    return () => clearInterval(id);
  }, [processing]);

  const runStabilization = async () => {
    if (!videoId) {
      toast.error('Select a video from Stream Manager first');
      return;
    }
    try {
      const quota = await runPipelineWithQuota({
        video_id: videoId,
        algorithm,
        strength: strength[0],
      });
      if (!quota.allowed) {
        setShowUpgradeModal(true);
        toast.error(quota.message || 'Free trial limit reached (5/5). Upgrade to Pro!');
        return;
      }
      setProcessing(true);
      setProgress(0);
      if (process.env.REACT_APP_BACKEND_URL) {
        await axios.post(
          `${API}/videos/${videoId}/stabilize`,
          {
            start_frame: frameRange[0],
            end_frame: frameRange[1],
            algorithm,
            strength: strength[0],
          },
          { withCredentials: true }
        );
      }
    } catch (_) {
      toast.error('Stabilization job failed to start');
      setProcessing(false);
    }
  };

  const addKeyframe = () => {
    if (keyframes.includes(currentFrame)) return;
    setKeyframes([...keyframes, currentFrame].sort((a, b) => a - b));
    toast.success(`Anchor set at frame ${currentFrame}`);
  };

  const removeKeyframe = (k) => setKeyframes(keyframes.filter(x => x !== k));

  return (
    <div className="min-h-screen dark-workspace flex flex-col" style={{ backgroundColor: '#0E0E0E', fontFamily: 'Inter, sans-serif' }}>
      {/* Header */}
      <header className="border-b border-white/5 px-6 py-3 flex items-center justify-between" style={{ backgroundColor: '#0A0A0A' }}>
        <div className="flex items-center gap-4">
          <button
            data-testid="back-button"
            onClick={() => navigate('/streams')}
            className="text-white/60 hover:text-white transition-colors flex items-center gap-2"
          >
            <ArrowLeft size={18} weight="bold" />
            <span className="text-sm">Streams</span>
          </button>
          <div className="text-white/30">›</div>
          <div>
            <div className="text-xs font-mono tracking-widest text-[#FF2E63]">// MODE</div>
            <div className="text-white font-bold">Video Stabilization Only</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-white/40 font-mono">
            {videoId ? `video_id: ${videoId.slice(0, 8)}…` : 'No video selected'}
          </span>
          <Button
            data-testid="run-stabilize-button"
            onClick={runStabilization}
            disabled={processing || !videoId}
            className="rounded-lg text-white font-semibold pill-lift disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #FF1A8C 0%, #FF4500 100%)' }}
          >
            {processing ? (
              <>
                <ArrowsClockwise size={16} weight="bold" className="mr-2 animate-spin" />
                {Math.round(progress)}%
              </>
            ) : (
              <>
                <Target size={16} weight="bold" className="mr-2" />
                Run Stabilization
              </>
            )}
          </Button>
        </div>
      </header>

      <div className="flex-1 flex">
        {/* Video Preview */}
        <main className="flex-1 p-6 flex flex-col">
          <div className="relative flex-1 rounded-2xl overflow-hidden border border-white/5 bg-black flex items-center justify-center" data-testid="stabilize-preview">
            <img
              src="https://images.pexels.com/photos/24244227/pexels-photo-24244227.jpeg"
              alt="Mission Footage"
              className="w-full h-full object-cover"
              style={{
                transform: `translate(${Math.sin(currentFrame / 10) * (1 - strength[0]) * 12}px, ${Math.cos(currentFrame / 8) * (1 - strength[0]) * 8}px)`,
                transition: 'transform 0.15s ease'
              }}
            />
            {/* Stabilization grid */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ opacity: 0.12 }}>
              <defs>
                <pattern id="stabgrid" width="60" height="60" patternUnits="userSpaceOnUse">
                  <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#FF2E63" strokeWidth="0.5" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#stabgrid)" />
            </svg>
            {/* HUD */}
            <div className="absolute top-4 left-4 backdrop-blur-md bg-black/70 px-3 py-2 rounded-lg text-white font-mono text-xs border border-white/10">
              FRAME {currentFrame} / {TOTAL_FRAMES}
            </div>
            <div className="absolute top-4 right-4 backdrop-blur-md bg-black/70 px-3 py-2 rounded-lg font-mono text-xs border border-white/10 flex items-center gap-2">
              <span className="text-white/60">ALGO:</span>
              <span className="text-[#FF6A2C] font-bold uppercase">{algorithm.replace('_', ' ')}</span>
            </div>
            <div className="absolute bottom-4 left-4 backdrop-blur-md bg-black/70 px-3 py-2 rounded-lg font-mono text-xs border border-white/10">
              <span className="text-white/60">STRENGTH:</span>
              <span className="text-[#FF2E63] font-bold ml-2">{strength[0].toFixed(2)}</span>
            </div>
            {processing && (
              <div className="absolute bottom-4 right-4 backdrop-blur-md bg-black/80 px-4 py-2 rounded-lg border border-[#FF2E63]/50">
                <div className="flex items-center gap-2 text-xs text-white font-mono">
                  <span className="inline-block w-2 h-2 rounded-full bg-[#FF2E63] animate-pulse" />
                  PROCESSING {Math.round(progress)}%
                </div>
              </div>
            )}
          </div>

          {/* Timeline / Frame Range */}
          <div className="mt-5 rounded-2xl border border-white/5 p-5" style={{ backgroundColor: '#0A0A0A' }} data-testid="timeline-section">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="text-xs font-mono tracking-widest text-[#FF2E63] mb-1">// TIMELINE</div>
                <div className="text-white text-sm font-bold">
                  Frame Range — <span className="font-mono text-[#FF6A2C]">{frameRange[0]}</span> to <span className="font-mono text-[#FF6A2C]">{frameRange[1]}</span>
                  <span className="text-white/40 ml-2">({frameRange[1] - frameRange[0]} frames)</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  data-testid="rewind-button"
                  onClick={() => setCurrentFrame(frameRange[0])}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white transition-colors"
                >
                  <Rewind size={14} weight="fill" />
                </button>
                <button
                  data-testid="play-button"
                  onClick={() => setPlaying(!playing)}
                  className="p-2.5 rounded-lg text-white transition-colors"
                  style={{ background: 'linear-gradient(135deg, #FF1A8C 0%, #FF4500 100%)' }}
                >
                  {playing ? <Pause size={14} weight="fill" /> : <Play size={14} weight="fill" />}
                </button>
                <button
                  data-testid="forward-button"
                  onClick={() => setCurrentFrame(frameRange[1])}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white transition-colors"
                >
                  <FastForward size={14} weight="fill" />
                </button>
                <button
                  data-testid="add-anchor-button"
                  onClick={addKeyframe}
                  className="ml-2 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white text-xs font-medium transition-colors flex items-center gap-1.5"
                >
                  <FlagBanner size={14} weight="fill" className="text-[#FF6A2C]" />
                  Add Anchor
                </button>
              </div>
            </div>

            {/* Range slider with keyframe markers */}
            <div className="relative pt-6 pb-4">
              {/* Keyframe markers */}
              {keyframes.map((k) => (
                <button
                  key={k}
                  data-testid={`anchor-${k}`}
                  onClick={() => removeKeyframe(k)}
                  className="absolute top-0 -translate-x-1/2 group"
                  style={{ left: `${(k / TOTAL_FRAMES) * 100}%` }}
                  title={`Click to remove anchor at frame ${k}`}
                >
                  <FlagBanner size={16} weight="fill" className="text-[#FF6A2C] hover:text-[#FF2E63] transition-colors" />
                  <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] font-mono text-white/50 group-hover:text-white">{k}</span>
                </button>
              ))}
              {/* Range slider */}
              <Slider
                data-testid="frame-range-slider"
                value={frameRange}
                onValueChange={setFrameRange}
                min={0}
                max={TOTAL_FRAMES}
                step={1}
                minStepsBetweenThumbs={10}
              />
              {/* Current frame indicator */}
              <div
                className="absolute top-6 -translate-x-1/2 pointer-events-none"
                style={{ left: `${(currentFrame / TOTAL_FRAMES) * 100}%` }}
              >
                <div className="w-0.5 h-6 bg-white" />
              </div>
            </div>

            {/* Frame scrub slider */}
            <div className="mt-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-white/60 font-mono">SCRUB</span>
                <span className="text-xs text-white font-mono">Frame {currentFrame}</span>
              </div>
              <Slider
                data-testid="scrub-slider"
                value={[currentFrame]}
                onValueChange={(v) => setCurrentFrame(v[0])}
                min={frameRange[0]}
                max={frameRange[1]}
                step={1}
              />
            </div>
          </div>
        </main>

        {/* Controls Panel */}
        <aside className="w-80 border-l border-white/5 p-6 space-y-6 overflow-y-auto" style={{ backgroundColor: '#0A0A0A' }}>
          <div>
            <div className="text-xs font-mono tracking-widest text-[#FF2E63] mb-1">// ALGORITHM</div>
            <h3 className="text-white font-bold text-base mb-4">Choose Stabilizer</h3>
            <div className="space-y-2">
              {ALGORITHMS.map(a => (
                <button
                  key={a.id}
                  data-testid={`algo-${a.id}`}
                  onClick={() => setAlgorithm(a.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${
                    algorithm === a.id
                      ? 'border-[#FF2E63] bg-[#FF2E63]/10'
                      : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                  }`}
                >
                  <div className={`font-semibold text-sm ${algorithm === a.id ? 'text-[#FF6A2C]' : 'text-white'}`}>{a.label}</div>
                  <div className="text-xs text-white/50 mt-0.5">{a.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="h-px bg-white/5" />

          <div>
            <div className="text-xs font-mono tracking-widest text-[#FF6A2C] mb-1">// TUNING</div>
            <h3 className="text-white font-bold text-base mb-4">Stabilization Strength</h3>
            <div className="flex items-center justify-between mb-3">
              <span className="text-white/60 text-sm">Aggressiveness</span>
              <span className="text-[#FF2E63] font-mono text-sm">{strength[0].toFixed(2)}</span>
            </div>
            <Slider
              data-testid="strength-slider"
              value={strength}
              onValueChange={setStrength}
              min={0}
              max={1}
              step={0.05}
            />
            <div className="flex justify-between text-[10px] text-white/40 font-mono mt-2">
              <span>Subtle</span>
              <span>Aggressive</span>
            </div>
          </div>

          <div className="h-px bg-white/5" />

          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <div className="text-xs font-mono tracking-widest text-white/40 mb-2">ANCHORS</div>
            <div className="text-2xl font-bold text-white font-mono">{keyframes.length}</div>
            <div className="text-xs text-white/50 mt-1">Click flag markers on the timeline to remove</div>
          </div>

          <Button
            data-testid="goto-analysis"
            onClick={() => navigate(`/analysis${videoId ? `?video=${videoId}` : ''}`)}
            variant="ghost"
            className="w-full text-white/70 hover:text-white hover:bg-white/5 rounded-xl border border-white/10"
          >
            View Analysis Graphs →
          </Button>
        </aside>
      </div>

      <UpgradeProModal
        open={showUpgradeModal}
        onOpenChange={setShowUpgradeModal}
        reason="limit"
      />
    </div>
  );
}
