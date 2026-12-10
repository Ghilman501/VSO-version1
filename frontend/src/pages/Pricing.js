import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ArrowUp, CheckCircle, LockSimple, Sparkle } from '@phosphor-icons/react';
import { toast } from 'sonner';

const FREE_FEATURES = [
  { label: 'Video Limit', detail: 'Maximum 5 videos (starter demo quota)' },
  { label: 'Video Stabilization', detail: 'Standard auto-stabilization with default settings' },
  { label: 'Object Detection & Tracking', detail: 'Basic YOLOv8 + tracking with default confidence/IoU thresholds' },
  { label: 'Playback & View', detail: 'Processed video preview with basic bounding boxes + IDs' },
  { label: 'Export / Download', detail: 'Standard MP4 export at standard resolution' },
];

const FREE_LIMITATIONS = [
  { label: '5-Video Quota Lock', detail: 'Processing blocks after 5 videos with an upgrade prompt' },
  { label: 'File Size & Duration Cap', detail: 'Max 50 MB or 30–60 seconds per video' },
  { label: 'Resolution Cap', detail: 'Input/output restricted to 720p (HD); 4K/high-FPS is Paid only' },
  { label: 'Advanced Tuning Locked', detail: 'Manual DIS strength, confidence/IoU sliders & class filters locked' },
  { label: 'Telemetry & Exports Limited', detail: 'Detailed charts, CSV/JSON metrics & side-by-side view locked' },
  { label: 'Queue Priority', detail: 'Standard / slower processing queue during heavy jobs' },
];

const PAID_FEATURES = [
  { label: 'Video Limit', detail: 'Unlimited videos processing' },
  { label: 'Full Stabilization Controls', detail: 'Custom Kalman Filter, Optical Flow & DIS strength adjustments' },
  { label: 'Custom Detection & Tracking', detail: 'Confidence & IoU thresholds + target class filtering (Person, Vehicle, etc.)' },
  { label: 'Side-by-Side Comparison', detail: 'Synchronized raw jittery vs. stabilized & tracked video view' },
  { label: 'Telemetry & Analytics Dashboard', detail: 'Frame displacement/jitter graphs, object counts & tracking metrics' },
  { label: 'Full Exports & History', detail: 'Clean processed video download, telemetry report export & saved mission history' },
  { label: 'Higher Limits & Priority', detail: 'Large file size/duration support, 4K/high-FPS & priority processing' },
];

const COMPARISON_ROWS = [
  { feature: 'Videos Allowed', free: '5 Videos', paid: 'Unlimited' },
  { feature: 'Video Stabilization', free: 'Basic / Default', paid: 'Full Custom Controls' },
  { feature: 'YOLOv8 + Tracking', free: 'Standard Presets', paid: 'Custom Thresholds & Class Filter' },
  { feature: 'Side-by-Side View', free: 'Limited / Locked', paid: 'Full Access' },
  { feature: 'Telemetry & Analytics', free: 'Basic Summary', paid: 'Full Charts & Metrics' },
  { feature: 'Video & Report Export', free: 'Basic Export', paid: 'Full HD Export + Reports' },
  { feature: 'Processing Priority', free: 'Standard Queue', paid: 'Priority Processing' },
];

export default function Pricing() {
  const navigate = useNavigate();
  const { user, upgradeToPro } = useAuth();

  const handleUpgradeClick = async () => {
    if (!user) {
      toast.info('Please sign in first to upgrade your account to Pro.');
      navigate('/');
      return;
    }
    try {
      await upgradeToPro();
      toast.success('Pro Plan activated! Unlimited video processing unlocked.');
      navigate('/dashboard');
    } catch {
      toast.error('Upgrade failed. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="w-full px-8 lg:px-12 py-5 flex items-center justify-between bg-white sticky top-0 z-50 border-b border-black/5">
        <div className="flex items-center gap-2">
          <img
            src="/VSO_logo.png"
            alt="VSO Logo"
            className="w-7 h-7 object-contain"
          />
          <span className="text-xl font-black tracking-tight text-black">VSO</span>
        </div>
        <Button
          data-testid="pricing-back-button"
          onClick={() => navigate('/')}
          variant="ghost"
          className="rounded-full text-black hover:bg-black/5"
        >
          <ArrowLeft size={18} weight="bold" className="mr-2" />
          Back to Home
        </Button>
      </header>

      {/* Hero Section */}
      <section className="px-4 sm:px-6 lg:px-8 pt-6">
        <div className="relative rounded-[36px] overflow-hidden fluid-gradient px-8 sm:px-14 lg:px-20 py-16 lg:py-20">
          <div
            className="absolute inset-0 opacity-[0.08] pointer-events-none"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
            }}
          />
          <div className="relative z-10 max-w-4xl mx-auto text-center">
            <div className="text-xs font-bold tracking-[0.2em] text-white/90 mb-5 inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-yellow-300 inline-block" />
              PLANS &amp; PRICING
            </div>
            <h1
              className="text-white font-black tracking-tight leading-[0.95]"
              style={{ fontSize: 'clamp(2.4rem, 6.5vw, 5.2rem)' }}
              data-testid="pricing-title"
            >
              Simple plans for every <span className="display-italic">mission</span>
            </h1>
            <p className="mt-6 text-white/95 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
              Start with our Free Starter tier to test stabilization and YOLOv8 tracking, or unlock unlimited aerial analytics with Pro.
            </p>
          </div>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="px-4 sm:px-6 lg:px-8 mt-12">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Free Tier */}
          <div
            data-testid="free-tier-card"
            className="rounded-3xl border border-black/10 bg-white p-8 sm:p-10 flex flex-col justify-between hover:border-black/25 transition-colors"
          >
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-mono tracking-widest text-[#FF2E63]">// STARTER / DEMO</span>
                <span className="px-3 py-1 rounded-full bg-black/[0.05] text-black/70 text-xs font-mono font-semibold">
                  5 Videos Limit
                </span>
              </div>
              <h2 className="text-3xl font-black text-black mt-3 tracking-tight">Free Tier</h2>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-4xl font-black text-black font-mono">$0</span>
                <span className="text-sm text-black/50">/ starter demo</span>
              </div>
              <p className="mt-4 text-sm text-black/65 leading-relaxed">
                For users who want to test the platform or process limited videos for basic stabilization and tracking tasks.
              </p>

              <div className="h-px bg-black/10 my-6" />

              <div className="text-xs font-mono tracking-widest text-black/50 mb-3">INCLUDED</div>
              <ul className="space-y-3">
                {FREE_FEATURES.map((item) => (
                  <li key={item.label} className="flex items-start gap-2.5 text-sm">
                    <CheckCircle size={18} weight="fill" className="text-[#FF4500] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-black">{item.label}:</span>{' '}
                      <span className="text-black/65">{item.detail}</span>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="text-xs font-mono tracking-widest text-black/50 mt-7 mb-3">LIMITATIONS</div>
              <ul className="space-y-2.5">
                {FREE_LIMITATIONS.map((item) => (
                  <li key={item.label} className="flex items-start gap-2.5 text-sm">
                    <LockSimple size={16} weight="bold" className="text-black/40 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-black/80">{item.label}:</span>{' '}
                      <span className="text-black/55">{item.detail}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              data-testid="choose-free-button"
              onClick={() => navigate('/')}
              className="mt-8 w-full py-3.5 px-6 rounded-full border border-black/15 bg-white text-black font-bold text-sm hover:bg-black hover:text-white transition-colors pill-lift"
            >
              Get Started Free (5 Videos)
            </button>
          </div>

          {/* Paid Tier */}
          <div
            data-testid="paid-tier-card"
            className="rounded-3xl border-2 border-[#FF2E63] bg-white p-8 sm:p-10 flex flex-col justify-between shadow-xl relative overflow-hidden"
          >
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-mono tracking-widest text-[#FF1A8C]">// PRO / UNLIMITED</span>
                <span className="px-3 py-1 rounded-full fluid-gradient-static text-white text-xs font-mono font-semibold inline-flex items-center gap-1.5">
                  <Sparkle size={12} weight="fill" />
                  Recommended
                </span>
              </div>
              <h2 className="text-3xl font-black text-black mt-3 tracking-tight">Paid Tier (Pro)</h2>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-4xl font-black text-black font-mono">Pro</span>
                <span className="text-sm text-black/50">/ unlimited missions</span>
              </div>
              <p className="mt-4 text-sm text-black/65 leading-relaxed">
                Built for surveillance operators, researchers, and heavy users who need uninterrupted workflows and full pipeline controls.
              </p>

              <div className="h-px bg-black/10 my-6" />

              <div className="text-xs font-mono tracking-widest text-[#FF2E63] mb-3">EVERYTHING UNLOCKED</div>
              <ul className="space-y-3.5">
                {PAID_FEATURES.map((item) => (
                  <li key={item.label} className="flex items-start gap-2.5 text-sm">
                    <CheckCircle size={18} weight="fill" className="text-[#FF2E63] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-black">{item.label}:</span>{' '}
                      <span className="text-black/70">{item.detail}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              data-testid="choose-paid-button"
              onClick={handleUpgradeClick}
              className="mt-8 w-full py-3.5 px-6 rounded-full text-white font-bold text-sm pill-lift inline-flex items-center justify-center gap-2"
              style={{ background: 'linear-gradient(135deg, #FF1A8C 0%, #FF4500 100%)' }}
            >
              Upgrade to Paid (Pro)
              <ArrowUp size={16} weight="bold" className="rotate-45" />
            </button>
          </div>
        </div>
      </section>

      {/* Comparison Table */}
      <section className="px-4 sm:px-6 lg:px-8 mt-14 mb-16">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6">
            <div className="text-xs font-mono tracking-widest text-[#FF2E63]">// COMPARISON</div>
            <h2 className="text-3xl font-black text-black tracking-tight mt-1">
              Free vs. <span className="display-italic text-[#FF4500]">Paid (Pro)</span>
            </h2>
          </div>

          <div className="rounded-3xl border border-black/10 overflow-hidden bg-white" data-testid="pricing-comparison-table">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-black/10 bg-black/[0.02]">
                    <th className="py-4 px-6 text-xs font-mono tracking-widest text-black/60 uppercase">Feature</th>
                    <th className="py-4 px-6 text-xs font-mono tracking-widest text-black/70 uppercase">Free Plan</th>
                    <th className="py-4 px-6 text-xs font-mono tracking-widest text-[#FF2E63] uppercase">Paid Plan (Pro)</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_ROWS.map((row, idx) => (
                    <tr
                      key={row.feature}
                      className={idx !== COMPARISON_ROWS.length - 1 ? 'border-b border-black/5' : ''}
                    >
                      <td className="py-4 px-6 text-sm font-bold text-black">{row.feature}</td>
                      <td className="py-4 px-6 text-sm text-black/60">{row.free}</td>
                      <td className="py-4 px-6 text-sm font-semibold text-black">{row.paid}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
