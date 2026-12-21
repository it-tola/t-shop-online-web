<template>
  <section class="reviews">
    <!-- Summary -->
    <div v-if="hasReviews" class="reviews__summary">
      <div class="reviews__score">
        <span class="reviews__score-num">{{ displayAverage.toFixed(1) }}</span>
        <div class="reviews__stars" :aria-label="`${displayAverage.toFixed(1)} out of 5`">
          <span
            v-for="n in 5"
            :key="n"
            class="star"
            :class="{ 'star--full': n <= Math.round(displayAverage) }"
          >★</span>
        </div>
        <span class="reviews__count">{{ formatCount(summary?.totalReviews ?? total) }} reviews</span>
      </div>

      <div class="reviews__bars">
        <div v-for="row in distribution" :key="row.stars" class="bar-row">
          <span class="bar-row__label">{{ row.stars }}★</span>
          <div class="bar-row__track">
            <div class="bar-row__fill" :style="{ width: row.pct + '%' }" />
          </div>
          <span class="bar-row__count">{{ row.count }}</span>
        </div>
      </div>
    </div>

    <div class="reviews__divider" v-if="hasReviews" />

    <!-- List -->
    <TransitionGroup v-if="reviews.length" name="review" tag="ul" class="reviews__list">
      <li v-for="review in reviews" :key="review.id" class="review-card">
        <div class="review-card__head">
          <span class="avatar" :style="{ background: avatarColor(review.id) }">
            {{ initials(review.userDisplayName) }}
          </span>

          <div class="review-card__who">
            <div class="review-card__name-row">
              <span class="review-card__name">{{ maskIdentity(review.userDisplayName) }}</span>
              <span v-if="review.verifiedPurchase" class="badge">
                <svg class="badge__drop" viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M6 0.5C6 0.5 1.5 6 1.5 8.5A4.5 4.5 0 0 0 6 13 4.5 4.5 0 0 0 10.5 8.5C10.5 6 6 0.5 6 0.5Z" />
                </svg>
                Verified purchase
              </span>
            </div>

            <div class="review-card__meta">
              <div class="reviews__stars reviews__stars--sm" :aria-label="`${review.rating} out of 5`">
                <span
                  v-for="n in 5"
                  :key="n"
                  class="star star--sm"
                  :class="{ 'star--full': n <= review.rating }"
                >★</span>
              </div>
              <span class="review-card__date">{{ formatDate(review.createdAt) }}</span>
            </div>
          </div>
        </div>

        <p class="review-card__comment">{{ review.comment }}</p>

        <section v-if="review.replies?.length" class="review-replies" :aria-label="`Replies to ${maskIdentity(review.userDisplayName)}'s review`">
          <article v-for="reply in sortedReplies(review.replies)" :key="reply.id" class="review-reply">
            <div class="review-reply__head"><strong>{{ maskIdentity(reply.userDisplayName) }}</strong><time :datetime="reply.createdAt">{{ formatDate(reply.createdAt) }}</time></div>
            <p>{{ reply.comment }}</p>
          </article>
        </section>

        <button v-if="isAuthenticated" type="button" class="reply-trigger"
          :aria-expanded="replyComposerId === review.id" :aria-controls="`reply-composer-${review.id}`"
          @click="toggleReplyComposer(review.id)">
          {{ replyComposerId === review.id ? 'Cancel reply' : 'Reply' }}
        </button>
        <div v-if="isAuthenticated && replyComposerId === review.id" :id="`reply-composer-${review.id}`" class="reply-composer">
          <textarea :value="replyDrafts[review.id] || ''" maxlength="2000" rows="2"
            :aria-label="`Reply to ${maskIdentity(review.userDisplayName)}'s review`" placeholder="Write a reply…"
            :disabled="submittingReplyId === review.id" @input="$emit('reply-draft', review.id, ($event.target as HTMLTextAreaElement).value)" />
          <div class="reply-composer__actions">
            <span>{{ (replyDrafts[review.id] || '').length }}/2000</span>
            <button type="button" aria-label="submit" :disabled="!(replyDrafts[review.id] || '').trim() || submittingReplyId === review.id"
              @click="$emit('submit-reply', review.id)">{{ submittingReplyId === review.id ? 'Sending…' : 'Send reply' }}</button>
          </div>
          <p v-if="replyErrors[review.id]" class="reply-error" role="alert">{{ replyErrors[review.id] }}</p>
        </div>
        <button v-else type="button" aria-label="singin" class="reply-signin" @click="$emit('sign-in')">Sign in to reply</button>

        <div class="review-card__footer">
          <span v-if="review.helpfulCount > 0" class="review-card__helpful-count">
            {{ formatCount(review.helpfulCount) }} found this helpful
          </span>
          <span v-else class="review-card__helpful-count review-card__helpful-count--muted">
            Was this helpful?
          </span>

          <div class="review-card__vote">
            <button :aria-label="`Mark ${maskIdentity(review.userDisplayName)}'s review helpful`"
              type="button"
              class="vote-btn"
              :class="{ 'vote-btn--active': votedReviewIds.includes(review.id) }"
              :disabled="votedReviewIds.includes(review.id) || votingReviewIds.includes(review.id)"
              @click="$emit('helpful', review.id)"
            >{{ votingReviewIds.includes(review.id) ? 'Saving…' : votedReviewIds.includes(review.id) ? 'Helpful ✓' : 'Helpful' }}</button>
          </div>
        </div>
        <p v-if="voteErrors[review.id]" class="reply-error" role="alert">{{ voteErrors[review.id] }}</p>
      </li>
    </TransitionGroup>

    <button aria-label="loadmore"
      v-if="hasReviews && hasNext"
      type="button"
      class="load-more"
      :disabled="loadingMore"
      @click="$emit('load-more')"
    >
      {{ loadingMore ? 'Loading…' : 'Show more reviews' }}
    </button>

    <!-- Empty state -->
    <div v-if="!hasReviews && !loadingInitial" class="empty">
      <svg class="empty__drop" viewBox="0 0 48 48" aria-hidden="true">
        <path
          d="M24 4C24 4 8 24 8 33.5C8 42.06 15.16 49 24 49C32.84 49 40 42.06 40 33.5C40 24 24 4 24 4Z"
          transform="translate(0,-3)"
        />
      </svg>
      <p class="empty__title">No reviews yet</p>
      <p class="empty__body">Be the first to share how this product worked for you.</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Review } from '../types/ProductReview'

const props = withDefaults(
  defineProps<{
    reviews: Review[]
    total?: number
    hasNext?: boolean
    loadingMore?: boolean
    loadingInitial?: boolean
    summary?: { averageRating: number; totalReviews: number; ratingDistribution: Record<string, number> | number[] } | null
    isAuthenticated?: boolean
    replyDrafts?: Record<string, string>
    submittingReplyId?: string | null
    replyErrors?: Record<string, string>
    votingReviewIds?: string[]
    votedReviewIds?: string[]
    voteErrors?: Record<string, string>
  }>(),
  {
    reviews: () => [],
    total: 0,
    hasNext: false,
    loadingMore: false,
    loadingInitial: false,
    summary: null,
    isAuthenticated: false,
    replyDrafts: () => ({}),
    submittingReplyId: null,
    replyErrors: () => ({}),
    votingReviewIds: () => [],
    votedReviewIds: () => [],
    voteErrors: () => ({}),
  }
)

defineEmits<{
  (e: 'load-more'): void
  (e: 'reply-draft', id: string, value: string): void
  (e: 'submit-reply', id: string): void
  (e: 'helpful', id: string): void
  (e: 'sign-in'): void
}>()

const hasReviews = computed(() => props.reviews.length > 0 || (props.summary?.totalReviews ?? 0) > 0)
const total = computed(() => props.total || props.reviews.length)
const replyComposerId = ref<string | null>(null)

function toggleReplyComposer(reviewId: string) {
  replyComposerId.value = replyComposerId.value === reviewId ? null : reviewId
}

const averageRating = computed(() => {
  if (!props.reviews.length) return 0
  const sum = props.reviews.reduce((acc, r) => acc + r.rating, 0)
  return sum / props.reviews.length
})
const displayAverage = computed(() => props.summary?.averageRating ?? averageRating.value)

const distribution = computed(() => {
  const counts = [5, 4, 3, 2, 1].map((star) => Array.isArray(props.summary?.ratingDistribution)
    ? props.summary.ratingDistribution[5 - star] || 0
    : Number(props.summary?.ratingDistribution?.[String(star)] ?? props.reviews.filter((review) => Math.round(review.rating) === star).length))
  const max = Math.max(1, ...counts)
  return counts.map((count, idx) => ({
    stars: 5 - idx,
    count,
    pct: Math.round((count / max) * 100),
  }))
})

function sortedReplies(replies: NonNullable<Review['replies']>) {
  return [...replies].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
}

const AVATAR_PALETTE = ['#B85C42', '#6B7A8F', '#9C8562', '#7A6B8F', '#5C8F7A']
function avatarColor(id: string) {
  let hash = 0
  for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash)
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length]
}

function initials(name: string) {
  const clean = name.replace(/^0+/, '').trim()
  if (/^\d/.test(clean)) return clean.slice(-2)
  const parts = clean.split(/[\s._@]+/).filter(Boolean)
  if (!parts.length) return '?'
  return parts.length === 1 ? parts[0].slice(0, 2).toUpperCase() : (parts[0][0] + parts[1][0]).toUpperCase()
}

/** Masks phone numbers and emails so raw contact info isn't shown in a public review list. */
function maskIdentity(name: string) {
  const phoneMatch = name.match(/^\d{6,}$/)
  if (phoneMatch) {
    return name.slice(0, 3) + '•••' + name.slice(-3)
  }
  const emailMatch = name.match(/^(.+)@(.+)$/)
  if (emailMatch) {
    const [, local, domain] = emailMatch
    const visible = local.slice(0, Math.min(3, local.length))
    return `${visible}•••@${domain}`
  }
  return name
}

function formatDate(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })
}

function formatCount(n: number) {
  if (n >= 1000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + 'k'
  return String(n)
}
</script>

<style scoped>
.reviews {
  --ink: var(--app-text-primary, #1f2937);
  --ink-muted: var(--app-text-secondary, #475569);
  --paper: var(--color-surface, #fff);
  --line: var(--color-app-line, #e5e7eb);
  --accent: var(--app-color, #15803d);
  --accent-soft: var(--app-color-light, #dcfce7);
  --verified: var(--color-success, #15803d);
  --verified-soft: var(--color-success-container, #dcfce7);
  color: var(--ink);
  background: var(--paper);
  padding: 20px 16px 28px;
}

/* Summary */
.reviews__summary {
  display: flex;
  gap: 28px;
  align-items: center;
}
.reviews__score {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 92px;
}
.reviews__score-num {
  line-height: 1;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.reviews__stars {
  margin-top: 6px;
  display: flex;
  gap: 2px;
}
.star {
  color: var(--line);
}
.star--full {
  color: var(--accent);
}
.reviews__count {
  margin-top: 6px;
  color: var(--ink-muted);
}

.reviews__bars {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.bar-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.bar-row__label {
  width: 8px;
  color: var(--ink-muted);
  text-align: right;
}
.bar-row__track {
  flex: 1;
  height: 6px;
  border-radius: 999px;
  background: var(--line);
  overflow: hidden;
}
.bar-row__count { width: 24px; color: var(--ink-muted); text-align: right; }
.bar-row__fill {
  height: 100%;
  border-radius: 999px;
  background: var(--accent);
  transition: width 0.4s ease;
}

.reviews__divider {
  height: 1px;
  background: var(--line);
  margin: 20px 0 4px;
}

/* List */
.reviews__list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.review-card {
  padding: 18px 0;
  border-bottom: 1px solid var(--line);
}
.review-card:last-child {
  border-bottom: none;
}
.review-card__head {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}
.avatar {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: 600;
  letter-spacing: 0.02em;
}
.review-card__who {
  flex: 1;
  min-width: 0;
}
.review-card__name-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.review-card__name {
  font-weight: 600;
}
.badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-weight: 600;
  color: var(--verified);
  background: var(--verified-soft);
  padding: 2px 8px;
  border-radius: 999px;
}
.badge__drop {
  width: 8px;
  height: 8px;
  fill: var(--verified);
}
.review-card__meta {
  margin-top: 4px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.review-card__date {
  color: var(--ink-muted);
}
.review-card__comment {
  margin: 10px 0 0;
  padding-left: 48px;
  line-height: 1.55;
  color: var(--ink);
}
.review-card__footer {
  margin-top: 10px;
  padding-left: 48px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.review-card__helpful-count {
  color: var(--ink-muted);
}
.review-card__helpful-count--muted {
  opacity: 0.75;
}
.review-replies { margin: 14px 0 0 48px; padding-left: 14px; border-left: 2px solid var(--line); }
.review-reply { padding: 9px 0; }
.review-reply__head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; color: var(--ink); }
.review-reply__head time { color: var(--ink-muted); }
.review-reply p { margin: 4px 0 0; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; }
.reply-composer { margin: 12px 0 0 48px; }
.reply-composer textarea { width: 100%; resize: vertical; border: 1px solid var(--line); border-radius: 8px; padding: 9px 11px; background: var(--paper); color: var(--ink); font: inherit; }
.reply-composer textarea:focus { outline: 2px solid var(--accent); outline-offset: 1px; }
.reply-composer__actions { display: flex; align-items: center; justify-content: flex-end; gap: 12px; margin-top: 6px; color: var(--ink-muted); }
.reply-composer__actions button { border: 0; border-radius: 7px; padding: 7px 14px; background: var(--accent); color: #fff; font-weight: 600; cursor: pointer; }
.reply-composer__actions button:disabled { opacity: .55; cursor: not-allowed; }
.reply-error { margin: 6px 0 0; color: var(--color-error, #b91c1c); }
.reply-signin { margin: 12px 0 0 48px; border: 0; padding: 0; background: none; color: var(--accent); font-weight: 600; cursor: pointer; }
.review-card__vote {
  display: flex;
  gap: 8px;
}
.vote-btn {
  font-weight: 600;
  padding: 5px 14px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: transparent;
  color: var(--ink);
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
}
.vote-btn:hover:not(:disabled) {
  border-color: var(--accent);
}
.vote-btn--active {
  background: var(--accent-soft);
  border-color: var(--accent);
  color: var(--accent);
}
.vote-btn:disabled {
  cursor: default;
  opacity: 0.55;
}

/* Load more */
.load-more {
  display: block;
  width: 100%;
  margin-top: 18px;
  padding: 11px;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: transparent;
  color: var(--accent);
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease;
}
.load-more:hover:not(:disabled) {
  background: var(--accent-soft);
}
.load-more:disabled {
  opacity: 0.6;
  cursor: default;
}

/* Empty state */
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 40px 20px;
}
.empty__drop {
  width: 40px;
  height: 40px;
  fill: none;
  stroke: var(--ink-muted);
  stroke-width: 1.4;
  opacity: 0.6;
  margin-bottom: 12px;
}
.empty__title {
  margin: 0;
  font-weight: 600;
  color: var(--ink);
}
.empty__body {
  margin: 4px 0 0;
  color: var(--ink-muted);
}

/* Transitions */
.review-enter-active,
.review-leave-active {
  transition: opacity 0.25s ease;
}
.review-enter-from,
.review-leave-to {
  opacity: 0;
}

@media (max-width: 640px) {
  .reviews { padding: 16px 0 24px; }
  .reviews__summary { align-items: flex-start; gap: 18px; }
  .reviews__score { min-width: 74px; }
  .reviews__bars { gap: 7px; }
  .review-card { padding: 16px 0; }
  .review-card__comment, .review-card__footer { padding-left: 0; }
  .review-replies, .reply-composer, .reply-signin { margin-left: 0; }
  .review-card__footer { align-items: flex-start; }
}
</style>
