import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowUp, Paperclip, ArrowLeft } from '@phosphor-icons/react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api/v1`;

export default function AIQuery() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);

  const handleQuery = async () => {
    if (!query.trim()) {
      toast.error('Please enter a query');
      return;
    }
    setLoading(true);
    setResponse('');
    try {
      const res = await fetch(`${API}/ai/query-video`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ query })
      });

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedResponse = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          try {
            const data = JSON.parse(line.slice(5));
            if (data.content) {
              accumulatedResponse += data.content;
              setResponse(accumulatedResponse);
            }
          } catch (_) { /* skip */ }
        }
      }
      toast.success('Query completed');
    } catch (error) {
      toast.error('Query failed');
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
          <span className="text-xl font-black tracking-tight text-black">LTOUS</span>
        </div>
        <Button
          data-testid="back-to-dashboard-button"
          onClick={() => navigate('/dashboard')}
          variant="ghost"
          className="rounded-full text-black hover:bg-black/5"
        >
          <ArrowLeft size={18} weight="bold" className="mr-2" />
          Back to Workspace
        </Button>
      </header>

      {/* Hero Gradient Section */}
      <section className="px-4 sm:px-6 lg:px-8 pt-6">
        <div className="relative rounded-[36px] overflow-hidden fluid-gradient px-8 sm:px-14 lg:px-20 py-20 lg:py-24">
          <div className="absolute inset-0 opacity-[0.08] pointer-events-none"
               style={{
                 backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"
               }}
          />

          <div className="relative z-10 max-w-5xl mx-auto text-center">
            <div className="text-xs font-bold tracking-[0.2em] text-white/90 mb-6 inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-yellow-300 inline-block" />
              AI VIDEO QUERY ENGINE
            </div>
            <h1
              className="text-white font-black tracking-tight leading-[0.95]"
              style={{ fontSize: 'clamp(2.5rem, 7vw, 6rem)' }}
              data-testid="ai-query-title"
            >
              Query mission footage with{' '}
              <span className="display-italic">AI</span>
            </h1>
            <p className="mt-8 text-white/95 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
              Extract specific event clips using natural language. Ask anything about your aerial telemetry, object tracks, or anomalies.
            </p>

            {/* Query Input */}
            <div className="mt-12 max-w-3xl mx-auto">
              <div className="bg-white rounded-3xl p-3 shadow-2xl ring-1 ring-white/40" data-testid="ai-query-container">
                <div className="px-5 pt-4 pb-2 min-h-[130px] text-left">
                  <textarea
                    data-testid="ai-query-input"
                    placeholder="Extract all clips where object tracking confidence drops below 80% during peak altitude"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="w-full bg-transparent text-black placeholder-black/40 text-base resize-none outline-none"
                    rows={3}
                  />
                </div>
                <div className="flex items-center justify-between px-3 pb-2">
                  <button
                    data-testid="attach-log-button"
                    className="flex items-center gap-2 px-4 py-2.5 rounded-full border border-black/10 text-sm font-medium text-black hover:bg-black/5 transition-colors"
                  >
                    <Paperclip size={16} weight="bold" />
                    Attach Log File
                  </button>
                  <button
                    data-testid="ai-execute-query-button"
                    onClick={handleQuery}
                    disabled={loading}
                    className="w-11 h-11 rounded-full bg-black text-white flex items-center justify-center hover:bg-[#FF2E63] transition-colors disabled:opacity-50"
                  >
                    <ArrowUp size={20} weight="bold" />
                  </button>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {[
                  'Find confidence drops',
                  'Detect altitude anomalies',
                  'Track speed variance',
                  'Frame drop analysis',
                ].map((chip) => (
                  <button
                    key={chip}
                    data-testid={`ai-chip-${chip.toLowerCase().replace(/\s+/g, '-')}`}
                    onClick={() => setQuery(chip)}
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

      {/* Response */}
      {(response || loading) && (
        <section className="px-4 sm:px-6 lg:px-8 mt-8 mb-12">
          <div className="max-w-3xl mx-auto rounded-3xl border border-black/10 bg-white p-8 shadow-sm" data-testid="ai-response-container">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg fluid-gradient-static flex items-center justify-center text-white font-bold text-sm">H</div>
              <div>
                <div className="text-xs font-mono tracking-widest text-[#FF2E63]">// VSO AI</div>
                <div className="font-bold text-black text-sm">Mission Analysis Report</div>
              </div>
            </div>
            <div className="text-black/85 leading-relaxed text-base whitespace-pre-wrap">
              {loading && !response ? (
                <div className="flex items-center gap-2 text-black/50">
                  <span className="inline-block w-2 h-2 rounded-full bg-[#FF2E63] animate-pulse" />
                  Analyzing footage…
                </div>
              ) : (
                response
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
