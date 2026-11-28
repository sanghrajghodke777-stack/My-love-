import { FormEvent, useState } from 'react';
import { Check, Heart, MessageCircleHeart, RotateCw, Send, Trash2 } from 'lucide-react';
import {
  REPLY_MOODS,
  ReplyEntry,
  formatReplyTimestamp,
  validateReplyInput,
} from '../utils/letterLogic';

interface ReplySectionProps {
  replies: ReplyEntry[];
  loading: boolean;
  loadError: string | null;
  onRetryLoad: () => void;
  onAddReply: (input: {
    senderName: string;
    mood: string;
    message: string;
  }) => Promise<void>;
  onDeleteReply: (id: string) => Promise<void>;
}

export function ReplySection({
  replies,
  loading,
  loadError,
  onRetryLoad,
  onAddReply,
  onDeleteReply,
}: ReplySectionProps) {
  const [senderName, setSenderName] = useState('');
  const [selectedMood, setSelectedMood] = useState<string>('');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [justSent, setJustSent] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    setJustSent(false);

    const validation = validateReplyInput({
      senderName,
      mood: selectedMood,
      message,
    });

    if (!validation.valid || !validation.sanitized) {
      setFormError(validation.error ?? 'Please write a short reply before sending.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddReply(validation.sanitized);
      setSenderName('');
      setSelectedMood('');
      setMessage('');
      setJustSent(true);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Could not save your reply right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await onDeleteReply(id);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section
      aria-labelledby="reply-heading"
      className="w-full pt-10 sm:pt-14 border-t border-[#E6DDD8]"
    >
      <div className="mb-6 sm:mb-8">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-[#7D2231] mb-2">
          <MessageCircleHeart className="w-4 h-4" aria-hidden="true" />
          <span>Your turn</span>
        </div>
        <h2
          id="reply-heading"
          className="font-serif text-3xl sm:text-4xl font-semibold text-[#1D1718] tracking-tight"
        >
          Write Back
        </h2>
        <p className="text-sm sm:text-base text-[#5E5254] mt-1.5">
          Whenever you are ready, pick a feeling or leave a note from your heart.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Composer Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-7 rounded-2xl border border-[#E7DFDA] bg-white p-5 sm:p-7 space-y-5"
        >
          <fieldset>
            <legend className="block text-sm font-medium text-[#2E2527] mb-2.5">
              How did this make you feel? (optional)
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {REPLY_MOODS.map((mood) => {
                const isSelected = selectedMood === mood;
                return (
                  <button
                    key={mood}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      setSelectedMood((prev) => (prev === mood ? '' : mood))
                    }
                    className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-sm font-medium transition-colors flex items-center justify-between gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8293D] ${
                      isSelected
                        ? 'border-[#B8293D] bg-[#FDF2F4] text-[#8F1D2E]'
                        : 'border-[#E5DDD8] bg-[#FCFAF7] text-[#3E3436] hover:border-[#CBBEC0]'
                    }`}
                  >
                    <span className="truncate">{mood}</span>
                    {isSelected && (
                      <Check className="w-4 h-4 shrink-0 text-[#B8293D]" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="reply-name"
              className="block text-sm font-medium text-[#2E2527] mb-1.5"
            >
              Your name (optional)
            </label>
            <input
              id="reply-name"
              type="text"
              value={senderName}
              maxLength={60}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Write your name"
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-[#DFD5D0] bg-[#FCFAF7] text-base text-[#1D1718] placeholder:text-[#8E8083] focus:outline-none focus:border-[#B8293D] focus:bg-white transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="reply-message"
              className="block text-sm font-medium text-[#2E2527] mb-1.5"
            >
              Your reply
            </label>
            <textarea
              id="reply-message"
              rows={4}
              value={message}
              maxLength={1000}
              onChange={(e) => {
                setMessage(e.target.value);
                if (formError) setFormError(null);
                if (justSent) setJustSent(false);
              }}
              placeholder="Write whatever is on your heart..."
              className="w-full px-4 py-3 rounded-xl border border-[#DFD5D0] bg-[#FCFAF7] text-base text-[#1D1718] placeholder:text-[#8E8083] focus:outline-none focus:border-[#B8293D] focus:bg-white transition-colors resize-y min-h-[120px]"
            />
            <div className="mt-1.5 flex items-center justify-between text-xs text-[#736568]">
              <span>Saved securely for both of us</span>
              <span className="tabular-nums">{message.length}/1000</span>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-[#E5B8BF] bg-[#FDF2F4] px-4 py-3 text-sm text-[#8F1D2E]"
            >
              {formError}
            </div>
          )}

          {justSent && !formError && (
            <div
              role="status"
              className="rounded-xl border border-[#CBE0D1] bg-[#F2F8F4] px-4 py-3 text-sm text-[#215938] flex items-center gap-2"
            >
              <Heart className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
              <span>Your reply has been saved.</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-[#B8293D] hover:bg-[#9D2032] disabled:opacity-60 active:scale-[0.99] text-white font-medium text-base inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8293D]"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{submitting ? 'Sending Reply...' : 'Send Reply'}</span>
          </button>
        </form>

        {/* Replies List */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-2xl font-semibold text-[#1D1718]">
              Replies
            </h3>
            <span className="text-xs text-[#736568] tabular-nums">
              {replies.length} {replies.length === 1 ? 'note' : 'notes'}
            </span>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-[#E7DFDA] bg-white p-6 text-sm text-[#6E5F62]">
              Loading replies...
            </div>
          ) : loadError ? (
            <div className="rounded-2xl border border-[#E5B8BF] bg-[#FDF2F4] p-5 space-y-3">
              <p className="text-sm text-[#8F1D2E]">{loadError}</p>
              <button
                type="button"
                onClick={onRetryLoad}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-[#D49AA3] bg-white text-sm font-medium text-[#8F1D2E] inline-flex items-center gap-2 hover:bg-[#FAF5F6] cursor-pointer"
              >
                <RotateCw className="w-4 h-4" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          ) : replies.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DDD2CC] bg-[#FAF6F2] p-6 text-center space-y-2">
              <Heart className="w-6 h-6 mx-auto text-[#B8293D]/70 stroke-[1.5]" aria-hidden="true" />
              <p className="font-serif text-xl text-[#2E2527]">
                Waiting for your reply
              </p>
              <p className="text-sm text-[#6E5F62]">
                Your message will appear right here as soon as you send it.
              </p>
            </div>
          ) : (
            <ul className="space-y-3" aria-label="Saved replies">
              {replies.map((entry) => (
                <li
                  key={entry.id}
                  className="rounded-2xl border border-[#E7DFDA] bg-white p-5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs">
                        <span className="font-semibold text-sm text-[#1D1718]">
                          {entry.senderName}
                        </span>
                        {entry.mood && (
                          <>
                            <span aria-hidden="true" className="text-[#9E8F92]">·</span>
                            <span className="text-[#9D2032] font-medium">
                              {entry.mood}
                            </span>
                          </>
                        )}
                      </div>
                      <time
                        dateTime={entry.createdAt}
                        className="block text-xs text-[#736568] tabular-nums"
                      >
                        {formatReplyTimestamp(entry.createdAt)}
                      </time>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(entry.id)}
                      disabled={deletingId === entry.id}
                      aria-label={`Delete reply from ${entry.senderName}`}
                      className="min-h-[36px] min-w-[36px] -mt-1 -mr-1 rounded-lg text-[#8E8083] hover:text-[#B8293D] hover:bg-[#FDF2F4] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <p className="text-sm sm:text-base text-[#2E2527] leading-relaxed whitespace-pre-wrap break-words">
                    {entry.message}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
