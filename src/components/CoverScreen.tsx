import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Heart, MailOpen } from 'lucide-react';
import { LetterContent } from '../utils/letterLogic';
import { ResilientImage } from './ResilientImage';

interface CoverScreenProps {
  letter: LetterContent;
  onOpenLetter: () => void;
}

const COVER_ART_URL = '/src/assets/images/cover_love_letter_1795870355740.jpg';

export function CoverScreen({
  letter,
  onOpenLetter,
}: CoverScreenProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="min-h-[100dvh] flex flex-col justify-between bg-[#FCFAF7] text-[#1D1718] safe-pt safe-pb">
      <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-5 flex items-center justify-between">
        <span className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#1D1718] whitespace-nowrap shrink-0">
          Yours Always
        </span>
      </header>

      <main className="flex-1 flex items-center w-full max-w-6xl mx-auto px-5 sm:px-8 py-4 sm:py-10">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Editorial Invitation */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-center order-2 lg:order-1"
          >
            <div className="flex items-center gap-2 text-xs sm:text-sm text-[#6E5F62] mb-4">
              <Heart className="w-3.5 h-3.5 text-[#B8293D] fill-[#B8293D]" aria-hidden="true" />
              <span>A little secret</span>
              <span aria-hidden="true">·</span>
              <span>For {letter.to}</span>
            </div>

            <h1
              className="font-serif font-semibold text-[#1D1718] tracking-tight leading-[1.06] mb-5"
              style={{
                fontSize: 'clamp(2.5rem, 5.2vw, 4.25rem)',
                textWrap: 'balance',
              }}
            >
              I have a surprise waiting for you.
            </h1>

            <p className="text-base sm:text-lg text-[#554A4C] leading-relaxed max-w-xl mb-8">
              Sealed inside is something I have wanted to tell you for a long time. Tap below whenever you are ready.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <button
                type="button"
                onClick={onOpenLetter}
                className="min-h-[52px] px-8 py-3.5 rounded-xl bg-[#B8293D] hover:bg-[#9D2032] active:scale-[0.98] text-white font-medium text-base inline-flex items-center justify-center gap-3 shadow-sm transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8293D]"
              >
                <MailOpen className="w-5 h-5" aria-hidden="true" />
                <span>Open Surprise</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <span className="text-sm text-[#6E5F62] text-center sm:text-left">
                From {letter.from}
              </span>
            </div>
          </motion.div>

          {/* Right Bespoke Sealed Envelope Artwork */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 order-1 lg:order-2 flex"
          >
            <div className="relative w-full rounded-2xl overflow-hidden border border-[#E7DFDA] bg-[#F5EFEA] aspect-[4/3] lg:aspect-auto lg:min-h-[460px]">
              <ResilientImage
                src={COVER_ART_URL}
                alt="Handcrafted ivory envelope sealed with a crimson floral wax seal beside camellia petals"
                className="w-full h-full object-cover"
                fallbackLabel="Sealed With Love"
              />
            </div>
          </motion.div>
        </div>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-4 border-t border-[#ECE4DF] flex flex-wrap items-center justify-between gap-2 text-xs text-[#736568]">
        <span>Made with love for {letter.to}</span>
        <span>Tap the surprise button to open</span>
      </footer>
    </div>
  );
}
