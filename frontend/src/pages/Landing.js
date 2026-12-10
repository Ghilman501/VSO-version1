import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import {
  ArrowUp, Paperclip, Crosshair, CaretDown, Target, Sparkle,
  ChartLine, Database, FilmStrip, Rocket, ShieldCheck, Flask, TrendUp
} from '@phosphor-icons/react';

const TOOLS_MENU = {
  featured: {
    title: 'Video Stabilization',
    desc: 'Kalman Filter, Optical Flow & DIS pipeline to eliminate aerial camera jitter.',
    icon: Target,
    route: '/stabilize',
  },
  items: [
    {
      title: 'Object Detection (YOLOv8)',
      desc: 'Multi-class tracking with confidence & IoU threshold tuning.',
      icon: Crosshair,
      route: '/dashboard',
    },
    {
      title: 'AI Video Query',
      desc: 'Extract mission events and anomalies using natural language.',
      icon: Sparkle,
      route: '/ai-query',
    },
    {
      title: 'Stream Manager',
      desc: 'Upload, organize, convert formats & export mission footage.',
      icon: FilmStrip,
      route: '/streams',
    },
    {
      title: 'Outcome Analysis',
      desc: 'Before vs. after jitter, displacement & detection quality charts.',
      icon: TrendUp,
      route: '/analysis',
    },
    {
      title: 'Telemetry Sync',
      desc: 'Altitude, velocity, frame drop & 30 Hz flight HUD metrics.',
      icon: Database,
      route: '/dashboard',
    },
  ],
};

const SOLUTIONS_MENU = {
  featured: {
    title: 'CanSat & UAV Missions',
    desc: 'Turn shaky high-altitude footage into stabilized, annotated mission intelligence.',
    icon: Rocket,
    route: '/dashboard',
  },
  items: [
    {
      title: 'Aerial Surveillance',
      desc: 'Persistent target IDs, bounding boxes & real-time confidence scoring.',
      icon: ShieldCheck,
      route: '/dashboard',
    },
    {
      title: 'Engineering & Research',
      desc: 'Reproducible Kalman, Optical Flow & DIS tuning for FYP & lab teams.',
      icon: Flask,
      route: '/stabilize',
    },
    {
      title: 'Post-Flight Analytics',
      desc: 'Exportable jitter, displacement & detection reports for debriefs.',
      icon: ChartLine,
      route: '/analysis',
    },
  ],
};

export default function Landing() {
  const navigate = useNavigate();
  const { user, login, register, loginWithGoogle } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [formData, setFormData] = useState({ email: '', password: '', name: '' });
  const [loading, setLoading] = useState(false);
  const [demoPrompt, setDemoPrompt] = useState('');
  const [openMenu, setOpenMenu] = useState(null);

  const handleMenuItemClick = (route) => {
    setOpenMenu(null);
    if (user) {
      navigate(route);
    } else {
      setAuthMode('login');
      setShowAuthModal(true);
    }
  };

  useEffect(() => {
    if (user) navigate('/dashboard');
  }, [user, navigate]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (authMode === 'login') {
        await login(formData.email, formData.password);
        toast.success('Welcome back!');
      } else {
        await register(formData.email, formData.password, formData.name);
        toast.success('Account created successfully!');
      }
      setShowAuthModal(false);
      navigate('/dashboard');
    } catch (error) {
      const detail = error.response?.data?.detail;
      let errorMsg = 'An error occurred';
      if (typeof detail === 'string') errorMsg = detail;
      else if (Array.isArray(detail)) errorMsg = detail.map((er) => er.msg).join(', ');
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setLoading(true);
    try {
      await loginWithGoogle();
      toast.success(authMode === 'login' ? 'Signed in with Google!' : 'Account created with Google!');
      setShowAuthModal(false);
      navigate('/dashboard');
    } catch (_) {
      toast.error('Google sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="w-full px-8 lg:px-12 py-5 flex items-center justify-between bg-white sticky top-0 z-50 border-b border-black/5">
        <div className="flex items-center gap-10">
          <div className="flex items-center gap-2">
            <img
        src="/VSO_logo.png"
        alt="VSO Logo"
        className="w-7 h-7 object-contain"
      />
            <span className="text-xl font-black tracking-tight text-black" data-testid="brand-logo">VSO</span>
          </div>
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-black/70"
            onMouseLeave={() => setOpenMenu(null)}
          >
            {/* Tools Dropdown */}
            <div
              className="relative py-2"
              onMouseEnter={() => setOpenMenu('tools')}
            >
              <button
                type="button"
                data-testid="nav-tools"
                onClick={() => setOpenMenu(openMenu === 'tools' ? null : 'tools')}
                className={`flex items-center gap-1 transition-colors ${
                  openMenu === 'tools' ? 'text-black font-semibold' : 'hover:text-black'
                }`}
              >
                Tools
                <CaretDown
                  size={13}
                  weight="bold"
                  className={`transition-transform duration-200 ${openMenu === 'tools' ? 'rotate-180' : ''}`}
                />
              </button>

              {openMenu === 'tools' && (
                <div
                  data-testid="tools-dropdown"
                  className="absolute left-0 top-full pt-2 z-50 w-[680px]"
                >
                  <div className="rounded-2xl bg-white border border-black/10 shadow-2xl p-5 grid grid-cols-[200px_1fr] gap-5">
                    {/* Featured left card */}
                    <button
                      type="button"
                      onClick={() => handleMenuItemClick(TOOLS_MENU.featured.route)}
                      className="text-left rounded-xl bg-black/[0.03] hover:bg-black/[0.06] p-4 flex flex-col justify-between transition-colors group"
                    >
                      <div>
                        <div className="w-9 h-9 rounded-lg bg-white border border-black/10 flex items-center justify-center mb-4 text-black group-hover:text-[#FF2E63] transition-colors">
                          <TOOLS_MENU.featured.icon size={20} weight="duotone" />
                        </div>
                        <div className="font-bold text-black text-sm">{TOOLS_MENU.featured.title}</div>
                        <p className="text-xs text-black/60 mt-1.5 leading-relaxed">
                          {TOOLS_MENU.featured.desc}
                        </p>
                      </div>
                      <span className="text-[11px] font-mono text-[#FF2E63] mt-4 inline-block">
                        Open tool →
                      </span>
                    </button>

                    {/* Right 2-col grid */}
                    <div className="grid grid-cols-2 gap-2">
                      {TOOLS_MENU.items.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.title}
                            type="button"
                            onClick={() => handleMenuItemClick(item.route)}
                            className="text-left rounded-xl p-3 hover:bg-black/[0.04] transition-colors group flex items-start gap-3"
                          >
                            <div className="mt-0.5 text-black/60 group-hover:text-[#FF2E63] transition-colors shrink-0">
                              <Icon size={18} weight="duotone" />
                            </div>
                            <div>
                              <div className="font-semibold text-black text-sm group-hover:text-[#FF2E63] transition-colors">
                                {item.title}
                              </div>
                              <p className="text-xs text-black/55 mt-0.5 leading-snug">
                                {item.desc}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => handleMenuItemClick('/dashboard')}
                        className="text-left rounded-xl p-3 bg-black/[0.03] hover:bg-black/[0.06] transition-colors"
                      >
                        <div className="font-semibold text-black text-sm">View All</div>
                        <p className="text-xs text-black/55 mt-0.5 leading-snug">
                          Open the full VSO workspace &amp; pipeline controls.
                        </p>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleMenuItemClick('/ai-query')}
              className="hover:text-black transition-colors py-2"
            >
              AI
            </button>

            {/* Solutions Dropdown */}
            <div
              className="relative py-2"
              onMouseEnter={() => setOpenMenu('solutions')}
            >
              <button
                type="button"
                data-testid="nav-solutions"
                onClick={() => setOpenMenu(openMenu === 'solutions' ? null : 'solutions')}
                className={`flex items-center gap-1 transition-colors ${
                  openMenu === 'solutions' ? 'text-black font-semibold' : 'hover:text-black'
                }`}
              >
                Solutions
                <CaretDown
                  size={13}
                  weight="bold"
                  className={`transition-transform duration-200 ${openMenu === 'solutions' ? 'rotate-180' : ''}`}
                />
              </button>

              {openMenu === 'solutions' && (
                <div
                  data-testid="solutions-dropdown"
                  className="absolute left-0 top-full pt-2 z-50 w-[560px]"
                >
                  <div className="rounded-2xl bg-white border border-black/10 shadow-2xl p-5 grid grid-cols-[190px_1fr] gap-5">
                    <button
                      type="button"
                      onClick={() => handleMenuItemClick(SOLUTIONS_MENU.featured.route)}
                      className="text-left rounded-xl bg-black/[0.03] hover:bg-black/[0.06] p-4 flex flex-col justify-between transition-colors group"
                    >
                      <div>
                        <div className="w-9 h-9 rounded-lg bg-white border border-black/10 flex items-center justify-center mb-4 text-black group-hover:text-[#FF2E63] transition-colors">
                          <SOLUTIONS_MENU.featured.icon size={20} weight="duotone" />
                        </div>
                        <div className="font-bold text-black text-sm">{SOLUTIONS_MENU.featured.title}</div>
                        <p className="text-xs text-black/60 mt-1.5 leading-relaxed">
                          {SOLUTIONS_MENU.featured.desc}
                        </p>
                      </div>
                      <span className="text-[11px] font-mono text-[#FF2E63] mt-4 inline-block">
                        Explore →
                      </span>
                    </button>

                    <div className="space-y-1.5">
                      {SOLUTIONS_MENU.items.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.title}
                            type="button"
                            onClick={() => handleMenuItemClick(item.route)}
                            className="w-full text-left rounded-xl p-3 hover:bg-black/[0.04] transition-colors group flex items-start gap-3"
                          >
                            <div className="mt-0.5 text-black/60 group-hover:text-[#FF2E63] transition-colors shrink-0">
                              <Icon size={18} weight="duotone" />
                            </div>
                            <div>
                              <div className="font-semibold text-black text-sm group-hover:text-[#FF2E63] transition-colors">
                                {item.title}
                              </div>
                              <p className="text-xs text-black/55 mt-0.5 leading-snug">
                                {item.desc}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <a
              href="/pricing"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="nav-pricing"
              className="hover:text-black transition-colors py-2"
            >
              Pricing
            </a>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <button
            data-testid="header-request-demo"
            className="hidden md:inline text-sm font-medium text-black/70 hover:text-black transition-colors"
          >
            Request a Demo
          </button>
          <button
            data-testid="header-signin-button"
            onClick={() => { setAuthMode('login'); setShowAuthModal(true); }}
            className="text-sm font-semibold text-black hover:text-[#FF2E63] transition-colors"
          >
            Sign In
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="px-4 sm:px-6 lg:px-8 pt-6">
        <div className="relative rounded-[36px] overflow-hidden fluid-gradient px-8 sm:px-14 lg:px-20 py-20 lg:py-28">
          {/* Subtle noise overlay */}
          <div className="absolute inset-0 opacity-[0.08] pointer-events-none"
               style={{
                 backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"
               }}
          />

          <div className="relative z-10 max-w-5xl mx-auto text-center">
            <h1
              className="text-white font-black tracking-tight leading-[0.95]"
              style={{ fontSize: 'clamp(2.5rem, 8vw, 7rem)' }}
              data-testid="landing-title"
            >
              Analyze video about{' '}
              <span className="display-italic">anything</span>
            </h1>

            <p className="mt-8 text-white/95 text-base sm:text-lg lg:text-xl font-medium max-w-2xl mx-auto leading-relaxed">
              AI-powered video stabilization and object tracking for CanSat missions and aerial telemetry. Built for engineering teams.
            </p>

            {/* Prompt input */}
            <div className="mt-14 max-w-3xl mx-auto">
              <div className="bg-white rounded-3xl p-3 shadow-2xl ring-1 ring-white/40" data-testid="hero-prompt-container">
                <div className="px-5 pt-4 pb-2 min-h-[110px] text-left">
                  <textarea
                    data-testid="hero-prompt-input"
                    value={demoPrompt}
                    onChange={(e) => setDemoPrompt(e.target.value)}
                    placeholder="Extract clips where target confidence drops below 80% at peak altitude..."
                    className="w-full bg-transparent text-black placeholder-black/40 text-base resize-none outline-none"
                    rows={3}
                  />
                </div>
                <div className="flex items-center justify-between px-3 pb-2">
                  <button
                    data-testid="hero-attach-button"
                    className="flex items-center gap-2 px-4 py-2.5 rounded-full border border-black/10 text-sm font-medium text-black hover:bg-black/5 transition-colors"
                  >
                    <Paperclip size={16} weight="bold" />
                    Attach Mission Video
                  </button>
                  <button
                    data-testid="hero-submit-button"
                    onClick={() => { setAuthMode('register'); setShowAuthModal(true); }}
                    className="w-11 h-11 rounded-full bg-black text-white flex items-center justify-center hover:bg-[#FF2E63] transition-colors"
                    aria-label="Submit"
                  >
                    <ArrowUp size={20} weight="bold" />
                  </button>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {['CanSat Footage', 'Object Tracking', 'Stabilization Demo', 'Telemetry Replay'].map((chip) => (
                  <button
                    key={chip}
                    data-testid={`hero-chip-${chip.toLowerCase().replace(/\s+/g, '-')}`}
                    onClick={() => setDemoPrompt(`Show me ${chip.toLowerCase()}`)}
                    className="px-4 py-1.5 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white text-xs font-medium hover:bg-white/30 transition-colors"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Preview Section */}
      <section className="px-4 sm:px-6 lg:px-8 mt-10">
        <div className="max-w-6xl mx-auto">
          <div className="relative rounded-[28px] overflow-hidden border border-black/10 shadow-xl bg-black" data-testid="landing-video-preview">
            <img
              src="https://images.pexels.com/photos/24244227/pexels-photo-24244227.jpeg"
              alt="Aerial Drone View"
              className="w-full h-[460px] object-cover"
            />
            {/* Crosshair */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <Crosshair size={80} weight="thin" color="#FFFFFF" style={{ filter: 'drop-shadow(0 0 8px rgba(255,46,99,0.6))' }} />
            </div>
            {/* Tracking box */}
            <div className="absolute top-28 left-32 w-32 h-32 border-2 border-[#FF2E63]" style={{ boxShadow: '0 0 25px rgba(255,46,99,0.6)' }}>
              <div className="absolute -top-7 left-0 text-[#FF2E63] text-xs font-mono font-bold backdrop-blur-md bg-white/90 px-2.5 py-1 rounded">
                Target [ID_01] — 94%
              </div>
            </div>
            {/* Telemetry HUD */}
            <div className="absolute bottom-5 left-5 backdrop-blur-md bg-black/60 px-4 py-3 rounded-lg text-white font-mono text-xs space-y-1">
              <div className="text-[#FF6A2C]">ALT: 1050 m  ·  VEL: 22.5 m/s</div>
              <div className="text-white/80">37.7749° N · 122.4194° W</div>
            </div>
            <div className="absolute bottom-5 right-5 backdrop-blur-md bg-black/60 px-3 py-2 rounded-lg text-white font-mono text-xs">
              <span className="inline-block w-2 h-2 rounded-full bg-[#FF2E63] mr-2 animate-pulse"/>
              REC · 30 FPS
            </div>
          </div>

          {/* Feature pills */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { title: 'YOLOv8 Detection', desc: 'Object tracking with confidence scoring' },
              { title: 'Stabilization', desc: 'Frame jitter reduction up to 92%' },
              { title: 'Telemetry Sync', desc: 'Altitude, velocity, roll/pitch/yaw at 30 Hz' },
            ].map((f) => (
              <div key={f.title} className="rounded-2xl border border-black/10 p-6 hover:border-[#FF2E63]/40 transition-colors">
                <div className="text-xs font-mono tracking-widest text-[#FF2E63] mb-2">// MODULE</div>
                <h3 className="text-lg font-bold text-black">{f.title}</h3>
                <p className="text-sm text-black/60 mt-2">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA / Footer */}
      <section className="px-4 sm:px-6 lg:px-8 mt-16 mb-10">
        <div className="max-w-6xl mx-auto rounded-[28px] fluid-gradient-static px-10 py-14 text-center">
          <h2 className="text-white font-black text-3xl sm:text-4xl lg:text-5xl tracking-tight">
            Ready to launch your <span className="display-italic">mission</span>?
          </h2>
          <p className="text-white/90 mt-4 max-w-xl mx-auto">
            Upload your CanSat footage and let AI handle the rest.
          </p>
          <button
            data-testid="cta-start-button"
            onClick={() => { setAuthMode('register'); setShowAuthModal(true); }}
            className="mt-8 inline-flex items-center gap-2 px-8 py-4 rounded-full bg-white text-black font-bold text-base pill-lift"
          >
            Start Analyzing — Free
            <ArrowUp size={18} weight="bold" className="rotate-45" />
          </button>
        </div>
      </section>

      {/* About Us Section */}
      <section id="about" className="px-4 sm:px-6 lg:px-8 mt-16 mb-12 scroll-mt-24" data-testid="about-section">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-10 items-start">
            {/* Left: heading */}
            <div>
              <div className="text-xs font-mono tracking-widest text-[#FF2E63] mb-3">// ABOUT US</div>
              <h2 className="text-black font-black tracking-tight leading-[1] text-5xl lg:text-6xl">
                Built for <span className="display-italic text-[#FF4500]">engineers</span>, by engineers.
              </h2>
              <p className="mt-6 text-black/60 text-base leading-relaxed">
VSO is a final-year engineering project that turns raw aerial footage from CanSat missions into stabilized, annotated, AI-queryable intelligence.
              </p>
              <div className="mt-7 flex flex-wrap gap-2">
                {['CanSat', 'FYP 2026', 'YOLOv8', 'Kalman', 'Recharts'].map(tag => (
                  <span key={tag} className="px-3 py-1.5 rounded-full bg-black/[0.04] text-black/70 text-xs font-mono">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Right: 3-card grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  num: '01',
                  title: 'Our Mission',
                  body: 'Make high-altitude video usable. Compensate for camera shake, track multiple objects in real time, and surface telemetry-grade insights anyone on the team can query in plain English.',
                  accent: '#FF1A8C'
                },
                {
                  num: '02',
                  title: 'The Tech',
                  body: 'A FastAPI + MongoDB backend powers JWT auth and async video pipelines. The React frontend layers Recharts visualizations over a streaming OpenAI GPT-5.2 query engine.',
                  accent: '#FF2E63'
                },
                {
                  num: '03',
                  title: 'Open & Reproducible',
                  body: 'Built as an academic project — every algorithm choice (Kalman, Optical Flow, DIS) is documented and tunable from the workspace. Export your processed data anytime.',
                  accent: '#FF4500'
                },
                {
                  num: '04',
                  title: 'Get In Touch',
                  body: 'Questions about the platform, collaboration, or contributing to the codebase? Reach the team through the GitHub repository linked in the academic submission.',
                  accent: '#FF6A2C'
                },
              ].map((card) => (
                <div
                  key={card.num}
                  className="rounded-2xl border border-black/10 p-6 hover:border-black/30 transition-colors bg-white"
                  data-testid={`about-card-${card.num}`}
                >
                  <div className="flex items-baseline gap-3 mb-3">
                    <span className="font-mono text-xs tracking-widest" style={{ color: card.accent }}>// {card.num}</span>
                    <h3 className="text-black font-bold text-lg">{card.title}</h3>
                  </div>
                  <p className="text-sm text-black/60 leading-relaxed">{card.body}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Team strip */}
          <div className="mt-12 rounded-2xl border border-black/10 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono tracking-widest text-[#FF2E63]">// THE TEAM</div>
              <div className="text-black font-bold text-lg mt-1">Engineering Final Year Project — 2026</div>
              <div className="text-sm text-black/50 mt-1">Developed at the Department of Electronics &amp; Telecom Engineering.</div>
            </div>
            <a
              href="mailto:team@vso.video"
              data-testid="about-contact-link"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-black text-white font-semibold text-sm pill-lift hover:bg-[#FF2E63] transition-colors"
            >
              Contact the team
              <ArrowUp size={14} weight="bold" className="rotate-45" />
            </a>
          </div>
        </div>
      </section>

      <footer className="px-8 lg:px-12 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-black/5">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-sm fluid-gradient-static" />
<span className="text-sm font-bold text-black">VSO</span>
        </div>
        <div className="text-sm text-black/60">
          <a href="#about" className="hover:text-black transition-colors" data-testid="footer-about-link">About Us</a>
          <span className="mx-3">·</span>
          <span>© 2026 VSO Video Analytics</span>
        </div>
      </footer>

      {/* Auth Modal - full bleed gradient style */}
      <Dialog open={showAuthModal} onOpenChange={setShowAuthModal}>
        <DialogContent
          className="max-w-md p-0 border-none bg-transparent shadow-none"
        >
          <div className="rounded-3xl overflow-hidden fluid-gradient-static p-8 sm:p-10">
            <DialogHeader className="text-left">
              <div className="text-xs font-bold tracking-[0.2em] text-white/90 mb-6 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-yellow-300 inline-block" />
                {authMode === 'login' ? 'LOG IN' : 'SIGN UP'} / <span className="text-white/60">{authMode === 'login' ? 'SIGN UP' : 'LOG IN'}</span>
              </div>
              <DialogTitle className="text-white text-4xl sm:text-5xl font-black tracking-tight leading-tight">
                {authMode === 'login' ? 'Sign In to' : 'Join'}{' '}
                <span className="display-italic">LTOUS</span>
              </DialogTitle>
              <DialogDescription className="text-white/90 text-sm sm:text-base mt-3">
                {authMode === 'login'
                  ? 'Access your mission dashboard, telemetry logs, and AI analytics tools.'
                  : 'Create an account to upload mission video and analyze aerial telemetry.'}
              </DialogDescription>
            </DialogHeader>

            <div className="mt-7">
              <Button
                type="button"
                data-testid="auth-google-button"
                onClick={handleGoogleAuth}
                disabled={loading}
                className="w-full h-12 rounded-full bg-white text-black hover:bg-white/90 font-semibold transition-all pill-lift flex items-center justify-center gap-3 shadow-sm"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                </svg>
                {authMode === 'login' ? 'Sign in with Google' : 'Sign up with Google'}
              </Button>

              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/25" />
                <span className="text-xs font-mono uppercase tracking-widest text-white/75">or</span>
                <div className="h-px flex-1 bg-white/25" />
              </div>
            </div>

            <form onSubmit={handleAuth} className="space-y-3">
              {authMode === 'register' && (
                <Input
                  data-testid="auth-name-input"
                  placeholder="Full Name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="bg-white/90 backdrop-blur border-none text-black placeholder-black/40 rounded-full h-12 px-5"
                  required
                />
              )}
              <Input
                data-testid="auth-email-input"
                type="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="bg-white/90 backdrop-blur border-none text-black placeholder-black/40 rounded-full h-12 px-5"
                required
              />
              <Input
                data-testid="auth-password-input"
                type="password"
                placeholder="Password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="bg-white/90 backdrop-blur border-none text-black placeholder-black/40 rounded-full h-12 px-5"
                required
              />
              <Button
                data-testid="auth-submit-button"
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-full bg-white text-black hover:bg-black hover:text-white font-bold transition-all pill-lift"
              >
                {loading ? 'Processing...' : (authMode === 'login' ? 'Continue with email' : 'Create account')}
              </Button>
            </form>

            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
                className="text-white/90 text-sm hover:text-white transition-colors"
                data-testid="auth-toggle-button"
              >
                {authMode === 'login'
                  ? "Don't have an account? Sign up"
                  : "Already have an account? Sign in"}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
