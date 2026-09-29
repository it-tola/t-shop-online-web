<template>
  <section class="reviews">
    <!-- Summary -->
    <div v-if="hasReviews" class="reviews__summary">
      <div class="reviews__score">
        <span class="reviews__score-num">{{ averageRating.toFixed(1) }}</span>
        <div class="reviews__stars" :aria-label="`${averageRating.toFixed(1)} out of 5`">
          <span
            v-for="n in 5"
            :key="n"
            class="star"
            :class="{ 'star--full': n <= Math.round(averageRating) }"
          >★</span>
        </div>
        <span class="reviews__count">{{ formatCount(total) }} reviews</span>
      </div>

      <div class="reviews__bars">
        <div v-for="row in distribution" :key="row.stars" class="bar-row">
          <span class="bar-row__label">{{ row.stars }}</span>
          <div class="bar-row__track">
            <div class="bar-row__fill" :style="{ width: row.pct + '%' }" />
          </div>
        </div>
      </div>
    </div>

    <div class="reviews__divider" v-if="hasReviews" />

    <!-- List -->
    <TransitionGroup v-if="hasReviews" name="review" tag="ul" class="reviews__list">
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

        <div class="review-card__footer">
          <span v-if="review.helpfulCount > 0" class="review-card__helpful-count">
            {{ formatCount(review.helpfulCount) }} found this helpful
          </span>
          <span v-else class="review-card__helpful-count review-card__helpful-count--muted">
            Was this helpful?
          </span>

          <div class="review-card__vote">
            <button aria-label="Yes"
              type="button"
              class="vote-btn"
              :class="{ 'vote-btn--active': feedback[review.id] === 'yes' }"
              :disabled="!!feedback[review.id]"
              @click="setFeedback(review.id, 'yes')"
            >Yes</button>
            <button aria-label="No"
              type="button"
              class="vote-btn"
              :class="{ 'vote-btn--active': feedback[review.id] === 'no' }"
              :disabled="!!feedback[review.id]"
              @click="setFeedback(review.id, 'no')"
            >No</button>
          </div>
        </div>
      </li>
    </TransitionGroup>

    <button
      v-if="hasReviews && hasNext"
      type="button"
      class="load-more"
      :disabled="loadingMore"
      @click="$emit('load-more')"
    >
      {{ loadingMore ? 'Loading…' : 'Show more reviews' }}
    </button>

    <!-- Empty state -->
    <div v-if="!hasReviews" class="empty">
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
import { computed, reactive } from 'vue'
import type { Review } from '../types/ProductReview'

const props = withDefaults(
  defineProps<{
    reviews: Review[]
    total?: number
    hasNext?: boolean
    loadingMore?: boolean
  }>(),
  {
    reviews: () => [],
    total: 0,
    hasNext: false,
    loadingMore: false,
  }
)

defineEmits<{ (e: 'load-more'): void }>()

const hasReviews = computed(() => props.reviews.length > 0)
const total = computed(() => props.total || props.reviews.length)

const averageRating = computed(() => {
  if (!props.reviews.length) return 0
  const sum = props.reviews.reduce((acc, r) => acc + r.rating, 0)
  return sum / props.reviews.length
})

const distribution = computed(() => {
  const counts = [0, 0, 0, 0, 0] // index 0 -> 5 stars ... index 4 -> 1 star
  props.reviews.forEach((r) => {
    const idx = 5 - Math.min(5, Math.max(1, Math.round(r.rating)))
    counts[idx]++
  })
  const max = Math.max(1, ...counts)
  return counts.map((count, idx) => ({
    stars: 5 - idx,
    pct: Math.round((count / max) * 100),
  }))
})

const feedback = reactive<Record<string, 'yes' | 'no'>>({})
function setFeedback(id: string, value: 'yes' | 'no') {
  feedback[id] = value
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
  --ink: #2a211d;
  --ink-muted: #8a7c74;
  --paper: #fffdfb;
  --line: #efe7e1;
  --accent: #b85c42;
  --accent-soft: #f3e2dc;
  --verified: #4f7a5c;
  --verified-soft: #e7efe8;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif;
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
  font-family: Georgia, 'Iowan Old Style', serif;
  font-size: 44px;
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
  font-size: 15px;
  color: var(--line);
}
.star--full {
  color: var(--accent);
}
.star--sm {
  font-size: 12px;
}
.reviews__count {
  margin-top: 6px;
  font-size: 12px;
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
  font-size: 11px;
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
  font-size: 13px;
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
  font-size: 13.5px;
  font-weight: 600;
}
.badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 10.5px;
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
  font-size: 11.5px;
  color: var(--ink-muted);
}
.review-card__comment {
  margin: 10px 0 0;
  padding-left: 48px;
  font-size: 13.5px;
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
  font-size: 11.5px;
  color: var(--ink-muted);
}
.review-card__helpful-count--muted {
  opacity: 0.75;
}
.review-card__vote {
  display: flex;
  gap: 8px;
}
.vote-btn {
  font-size: 12px;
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
  font-size: 13px;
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
  font-size: 14.5px;
  font-weight: 600;
  color: var(--ink);
}
.empty__body {
  margin: 4px 0 0;
  font-size: 12.5px;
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
</style>