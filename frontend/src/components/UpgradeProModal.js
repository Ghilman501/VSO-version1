import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle, Sparkle, ArrowUp } from '@phosphor-icons/react';
import { toast } from 'sonner';

export default function UpgradeProModal({ open, onOpenChange, reason }) {
  const { user, upgradeToPro } = useAuth();
  const [upgrading, setUpgrading] = useState(false);

  const used = user?.videos_used ?? 0;
  const limit = user?.free_video_limit ?? 5;

  const handleUpgrade = async () => {
    setUpgrading(true);
    try {
      await upgradeToPro();
      toast.success('Pro Plan activated! Unlimited video processing unlocked.');
      onOpenChange(false);
    } catch {
      toast.error('Failed to upgrade to Pro. Please try again.');
    } finally {
      setUpgrading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-md p-0 border-none bg-transparent shadow-none"
        data-testid="upgrade-pro-modal"
      >
        <div className="rounded-3xl overflow-hidden fluid-gradient-static p-8 sm:p-10">
          <DialogHeader className="text-left">
            <div className="text-xs font-bold tracking-[0.2em] text-white/90 mb-4 flex items-center gap-2">
              <Sparkle size={14} weight="fill" className="text-yellow-300" />
              {reason === 'limit' ? `FREE TRIAL LIMIT REACHED (${used}/${limit})` : 'UPGRADE TO PRO'}
            </div>
            <DialogTitle className="text-white text-3xl sm:text-4xl font-black tracking-tight leading-tight">
              Unlock <span className="display-italic">Unlimited</span> Processing
            </DialogTitle>
            <DialogDescription className="text-white/90 text-sm sm:text-base mt-3">
              {reason === 'limit'
                ? `You have used all ${limit} free trial videos. Upgrade to Pro to keep running OpenCV stabilization, YOLOv8 detection, and BoT-SORT tracking without limits.`
                : 'Get unlimited video processing, custom stabilization controls, side-by-side comparison, and full telemetry exports.'}
            </DialogDescription>
          </DialogHeader>

          <ul className="mt-6 space-y-2.5 text-sm text-white/95">
            {[
              'Unlimited videos (no 5-video cap)',
              'Full Kalman, Optical Flow & DIS tuning',
              'Custom YOLOv8 confidence, IoU & class filters',
              'Full telemetry charts & HD/4K exports',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle size={16} weight="fill" className="text-yellow-300 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-7 space-y-2.5">
            <Button
              type="button"
              data-testid="confirm-upgrade-pro-button"
              onClick={handleUpgrade}
              disabled={upgrading}
              className="w-full h-12 rounded-full bg-white text-black hover:bg-black hover:text-white font-bold transition-all pill-lift flex items-center justify-center gap-2"
            >
              {upgrading ? 'Activating Pro...' : 'Buy Pro — Unlock Unlimited'}
              <ArrowUp size={16} weight="bold" className="rotate-45" />
            </Button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="w-full py-2 text-xs font-medium text-white/80 hover:text-white transition-colors"
            >
              Maybe later
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
