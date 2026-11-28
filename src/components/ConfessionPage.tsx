import { MouseEvent, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, Heart } from 'lucide-react';
import {
  FloatingHeartParticle,
  LetterContent,
  ReplyEntry,
  createFloatingHeartBurst,
} from '../utils/letterLogic';
import { ReplySection } from './ReplySection';
import { ResilientImage } from './ResilientImage';

interface ConfessionPageProps {
  letter: LetterContent;
  heartsCount: number;
  replies: ReplyEntry[];
  repliesLoading: boolean;
  repliesError: string | null;
  onBackToCover: () => void;
  onSendHeart: () => Promise<void>;
  onRetryReplies: () => void;
  onAddReply: (input: {
    senderName: string;
    mood: string;
    message: string;
  }) => Promise<void>;
  onDeleteReply: (id: string) => Promise<void>;
}

const CONFESSION_ART_URL = '/src/assets/images/confession_bloom_art_1795870356142.jpg';
const WAX_SEAL_URL = '/src/assets/images/reply_keepsake_seal_1795870356545.jpg';

export function ConfessionPage({
  letter,
  heartsCount,
  replies,
  repliesLoading,
  repliesError,
  onBackToCover,
  onSendHeart,
  onRetryReplies,
  onAddReply,
  onDeleteReply,
}: ConfessionPageProps) {
  const prefersReducedMotion = useReducedMotion();
  const [floatingHearts, setFloatingHearts] = useState<FloatingHeartParticle[]>([]);
  const [heartPulse, setHeartPulse] = useState(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const timerId of timersRef.current) {
        window.clearTimeout(timerId);
      }
      timersRef.current = [];
    };
  }, []);

  async function handleHeartTap(event: MouseEvent<HTMLButtonElement>) {
    setHeartPulse(true);
    const pulseTimer = window.setTimeout(() => setHeartPulse(false), 260);
    timersRef.current.push(pulseTimer);

    const rect = event.currentTarget.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + 8;
    const seed = Date.now() + Math.floor(Math.random() * 1000);
    const count = prefersReducedMotion ? 1 : 6;
    const burst = createFloatingHeartBurst(originX, originY, seed, count);
    const batchIds = new Set(burst.map((item) => item.id));

    setFloatingHearts((prev) => [...prev.slice(-18), ...burst]);
    const clearTimer = window.setTimeout(() => {
      setFloatingHearts((prev) => prev.filter((item) => !batchIds.has(item.id)));
    }, 2500);
    timersRef.current.push(clearTimer);

    await onSendHeart();
  }

  return (
    <div className="min-h-[100dvh] bg-[#FCFAF7] text-[#1D1718] flex flex-col safe-pb">
      {/* Screen-wide Floating Heart Feedback Layer */}
      <div
        aria-hidden="true"
        data-testid="floating-hearts-layer"
        className="fixed inset-0 z-40 pointer-events-none overflow-hidden"
      >
        <AnimatePresence>
          {floatingHearts.map((item) => (
            <motion.div
              key={item.id}
              style={{
                position: 'fixed',
                left: item.originX,
                top: item.originY,
                marginLeft: -(item.sizePx / 2),
                marginTop: -(item.sizePx / 2),
              }}
              initial={{ opacity: 0.95, y: 0, x: 0, scale: 0.7, rotate: 0 }}
              animate={
                prefersReducedMotion
                  ? { opacity: [0.95, 1, 0], y: -36, scale: 1 }
                  : {
                      opacity: [0.95, 1, 0.9, 0],
                      y: item.riseY,
                      x: item.driftX,
                      scale: [0.7, 1.2, 1.05, 0.85],
                      rotate: item.rotateDeg,
                    }
              }
              exit={{ opacity: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0.9 : item.durationSec,
                delay: prefersReducedMotion ? 0 : item.delaySec,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="text-[#C8233C] drop-shadow-sm"
            >
              <Heart
                style={{ width: item.sizePx, height: item.sizePx }}
                className="fill-current"
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {/* Compact Sticky Top Bar (56px height, well under 15% mobile cap) */}
      <header className="sticky top-0 z-30 h-14 bg-[#FCFAF7]/90 backdrop-blur-md border-b border-[#ECE4DF] safe-pt">
        <div className="h-full max-w-5xl mx-auto px-4 sm:px-8 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToCover}
            className="min-h-[44px] px-2.5 -ml-2 rounded-lg text-sm font-medium text-[#4E4345] hover:text-[#1D1718] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8293D]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </button>

          <span className="font-serif text-lg sm:text-xl font-semibold text-[#1D1718] truncate">
            For {letter.to}
          </span>

          <span className="w-16 shrink-0" aria-hidden="true" />
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-5 sm:px-8 py-8 sm:py-12 space-y-12 sm:space-y-16">
        {/* Confession Hero + Message */}
        <motion.article
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch"
        >
          {/* Left: Botanical Rose Illustration */}
          <div className="lg:col-span-5 flex">
            <div className="w-full rounded-2xl overflow-hidden border border-[#E7DFDA] bg-[#F5EFEA] aspect-[4/3] lg:aspect-auto lg:min-h-[420px]">
              <ResilientImage
                src={CONFESSION_ART_URL}
                alt="Watercolor botanical illustration of crimson roses in warm candlelight on textured cotton paper"
                className="w-full h-full object-cover"
                fallbackLabel="With All My Heart"
              />
            </div>
          </div>

          {/* Right: "I Love You" Letter */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-sm text-[#7D2231] font-medium mb-2">
              Dearest {letter.to},
            </p>

            <h1
              className="font-serif font-semibold text-[#1D1718] tracking-tight leading-[1.02] mb-6"
              style={{
                fontSize: 'clamp(2.85rem, 6vw, 4.75rem)',
                textWrap: 'balance',
              }}
            >
              {letter.headline}
            </h1>

            <div className="space-y-4 text-base sm:text-lg text-[#2E2527] leading-[1.75] max-w-2xl">
              <p className="whitespace-pre-wrap break-words">{letter.message}</p>
            </div>

            <div className="mt-7 pt-6 border-t border-[#ECE4DF] flex flex-wrap items-center justify-between gap-6">
              <div>
                <p className="text-sm text-[#6E5F62]">{letter.closing}</p>
                <p className="font-serif italic text-2xl text-[#1D1718] mt-0.5">
                  {letter.from}
                </p>
              </div>

              {/* Tactile Wax Seal & Heartbeat Counter */}
              <div className="relative flex items-center gap-3.5">
                <button
                  type="button"
                  onClick={handleHeartTap}
                  className={`min-h-[48px] pl-2 pr-4 py-1.5 rounded-xl border bg-white hover:border-[#B8293D] active:scale-[0.97] transition-all inline-flex items-center gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8293D] ${
                    heartPulse
                      ? 'scale-[1.04] border-[#B8293D] bg-[#FDF2F4]'
                      : 'border-[#E5D5D7]'
                  }`}
                >
                    <span className="w-9 h-9 rounded-lg overflow-hidden shrink-0 border border-[#ECE4DF]">
                      <ResilientImage
                        src={WAX_SEAL_URL}
                        alt="Crimson heart wax seal"
                        className="w-full h-full object-cover"
                        fallbackLabel="Seal"
                      />
                    </span>
                    <span className="text-sm font-medium text-[#1D1718] whitespace-nowrap">
                      Send Heart
                    </span>
                    <span className="text-xs font-semibold text-[#B8293D] tabular-nums inline-flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      {heartsCount}
                    </span>
                  </button>
              </div>
            </div>
          </div>
        </motion.article>

        {/* Reply Section */}
        <ReplySection
          replies={replies}
          loading={repliesLoading}
          loadError={repliesError}
          onRetryLoad={onRetryReplies}
          onAddReply={onAddReply}
          onDeleteReply={onDeleteReply}
        />
      </main>

      <footer className="w-full max-w-5xl mx-auto px-5 sm:px-8 py-6 border-t border-[#ECE4DF] flex flex-wrap items-center justify-between gap-2 text-xs text-[#736568]">
        <span>Yours Always</span>
        <span>Private Keepsake · Reply anytime</span>
      </footer>
    </div>
  );
}
