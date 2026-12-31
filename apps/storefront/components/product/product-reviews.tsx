"use client";

import type { ReviewDto } from "@dec-walls/domain/catalog";
import {
  REVIEW_BODY_MAX,
  REVIEW_BODY_MIN,
  REVIEW_TITLE_MAX,
  ratingSummary,
} from "@dec-walls/domain/catalog/reviews";
import { BadgeCheck, Star } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type FormEvent } from "react";
import { isNewDesign } from "@/lib/landing-design";
import styles from "./product-reviews.module.css";

const PAGE_SIZE = 5;
const RATING_WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

type Eligibility = { signedIn: boolean; alreadyReviewed: boolean } | null;
type FieldErrors = Partial<Record<"rating" | "title" | "body" | "form", string>>;

/** Rating summary, the approved reviews and a form for signed-in customers. */
export function ProductReviews({ productId, productSlug, reviews }: { productId: string; productSlug: string; reviews: ReviewDto[] }) {
  const summary = ratingSummary(reviews);
  const [shown, setShown] = useState(PAGE_SIZE);
  const [eligibility, setEligibility] = useState<Eligibility>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(`/api/reviews?productId=${encodeURIComponent(productId)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Eligibility) => {
        if (!live) return;
        setEligibility(data ?? { signedIn: false, alreadyReviewed: false });
        // Back from signing in with a review already written: open the form with it.
        if (isNewDesign && data?.signedIn && readDraft(productId)) setFormOpen(true);
      })
      .catch(() => {
        if (live) setEligibility({ signedIn: false, alreadyReviewed: false });
      });
    return () => {
      live = false;
    };
  }, [productId]);

  const signInHref = `/account?returnTo=${encodeURIComponent(`/products/${productSlug}#reviews`)}`;

  const written = (
    <>
      {reviews.length ? (
        <ol className={styles.list}>
          {reviews.slice(0, shown).map((review) => <ReviewItem key={review.id} review={review} />)}
        </ol>
      ) : null}
      {reviews.length > shown ? (
        <button type="button" className={styles.moreButton} onClick={() => setShown((n) => n + PAGE_SIZE)}>
          Show more reviews ({reviews.length - shown})
        </button>
      ) : null}
    </>
  );

  if (isNewDesign) {
    return (
      <div className={`${styles.reviews} ${styles.inPlace}`} id="reviews">
        <div className={styles.topRow}>
          <div className={styles.topSummary}>
            <Stars rating={summary.average} size={18} label={summary.count ? undefined : "No ratings yet"} />
            <p>{summary.count ? `${summary.average.toFixed(1)} from ${summary.count} ${summary.count === 1 ? "review" : "reviews"}` : "Be the first to write a review"}</p>
          </div>
          <div className={styles.topAction}>
            <button type="button" className={styles.writeButton} aria-expanded={formOpen} aria-controls="write-review" onClick={() => setFormOpen((open) => !open)}>
              {formOpen && !sent ? "Cancel review" : "Write a review"}
            </button>
          </div>
        </div>
        <div id="write-review" className={`${styles.drawer} ${formOpen ? styles.drawerOpen : ""}`} inert={!formOpen}>
          <div className={styles.drawerInner}>
            <div className={styles.drawerContent}>
              <h3>Write a review</h3>
              {sent ? (
                <p className={styles.success} role="status">
                  Thank you. Your review was sent and will appear here once our team has checked it.
                </p>
              ) : eligibility?.alreadyReviewed ? (
                <p className={styles.muted}>You have already reviewed this product. Thank you.</p>
              ) : (
                <ReviewForm
                  key={eligibility?.signedIn ? "signed-in" : "visitor"}
                  productId={productId}
                  signInHref={eligibility?.signedIn ? undefined : signInHref}
                  onCancel={() => setFormOpen(false)}
                  onSent={() => setSent(true)}
                />
              )}
            </div>
          </div>
        </div>
        {written}
      </div>
    );
  }

  return (
    <div className={styles.reviews} id="reviews">
      {summary.count ? (
        <div className={styles.summary}>
          <div className={styles.average}>
            <span className={styles.averageNumber}>{summary.average.toFixed(1)}</span>
            <Stars rating={summary.average} size={18} />
            <span className={styles.muted}>
              Based on {summary.count} {summary.count === 1 ? "review" : "reviews"}
            </span>
          </div>
          <ul className={styles.bars} aria-label="Ratings breakdown">
            {[5, 4, 3, 2, 1].map((stars) => {
              const n = summary.byStars[stars - 1];
              return (
                <li key={stars} className={styles.barRow}>
                  <span className={styles.barLabel}>{stars} star</span>
                  <span className={styles.bar} aria-hidden="true">
                    <span className={styles.barFill} style={{ width: `${(n / summary.count) * 100}%` }} />
                  </span>
                  <span className={styles.barCount}>
                    {n}
                    <span className="sr-only"> {n === 1 ? "review" : "reviews"}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className={styles.empty}>No reviews yet. Bought this piece? Tell other customers what you think.</p>
      )}

      <div className={styles.writeArea}>
        {sent ? (
          <p className={styles.success} role="status">
            Thank you. Your review was sent and will appear here once our team has checked it.
          </p>
        ) : eligibility === null ? null : !eligibility.signedIn ? (
          <p className={styles.muted}>
            <Link href={signInHref} className={styles.link}>Sign in</Link> to write a review.
          </p>
        ) : eligibility.alreadyReviewed ? (
          <p className={styles.muted}>You have already reviewed this product. Thank you.</p>
        ) : formOpen ? (
          <ReviewForm productId={productId} onCancel={() => setFormOpen(false)} onSent={() => setSent(true)} />
        ) : (
          <button type="button" className={styles.writeButton} onClick={() => setFormOpen(true)}>
            Write a review
          </button>
        )}
      </div>

      {written}
    </div>
  );
}

function ReviewItem({ review }: { review: ReviewDto }) {
  return (
    <li className={styles.item}>
      <div className={styles.itemHead}>
        <Stars rating={review.rating} size={14} />
        {review.title ? <h3 className={styles.itemTitle}>{review.title}</h3> : null}
      </div>
      {review.body ? <p className={styles.itemBody}>{review.body}</p> : null}
      <p className={styles.itemMeta}>
        <span className={styles.author}>{review.customerName}</span>
        {review.verifiedPurchase ? (
          <span className={styles.verified}>
            <BadgeCheck size={14} strokeWidth={1.8} aria-hidden="true" /> Verified purchase
          </span>
        ) : null}
        <time dateTime={review.createdAt}>
          {new Date(review.createdAt).toLocaleDateString("en-PK", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Karachi" })}
        </time>
      </p>
      {review.reply ? (
        <div className={styles.reply}>
          <p className={styles.replyFrom}>Reply from Dec Walls</p>
          <p className={styles.itemBody}>{review.reply}</p>
        </div>
      ) : null}
    </li>
  );
}

type Draft = { rating: number; title: string; body: string };
const draftKey = (productId: string) => `dec-walls-review-${productId}`;

/** A review written before signing in, kept in this browser tab only. */
function readDraft(productId: string): Draft | null {
  if (typeof window === "undefined") return null;
  try {
    const draft = JSON.parse(window.sessionStorage.getItem(draftKey(productId)) ?? "null");
    return draft && typeof draft.rating === "number" && typeof draft.title === "string" && typeof draft.body === "string" ? draft : null;
  } catch {
    return null;
  }
}

function ReviewForm({ productId, signInHref, onCancel, onSent }: {
  productId: string;
  /** Set for visitors who are not signed in: their review is kept while they sign in, then sent by them. */
  signInHref?: string;
  onCancel: () => void;
  onSent: () => void;
}) {
  const router = useRouter();
  const [draft] = useState(() => (isNewDesign && !signInHref ? readDraft(productId) : null));
  const uid = useId();
  const [rating, setRating] = useState(draft?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState(draft?.title ?? "");
  const [body, setBody] = useState(draft?.body ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sending, setSending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    const next: FieldErrors = {};
    if (rating < 1) next.rating = "Choose a rating from 1 to 5 stars";
    if (body.trim().length < REVIEW_BODY_MIN) next.body = `Write at least ${REVIEW_BODY_MIN} characters`;
    setErrors(next);
    if (Object.keys(next).length) return;

    if (signInHref) {
      try {
        window.sessionStorage.setItem(draftKey(productId), JSON.stringify({ rating, title, body }));
      } catch {}
      router.push(signInHref);
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, rating, title, body }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; fieldErrors?: FieldErrors };
      if (res.ok) {
        try {
          window.sessionStorage.removeItem(draftKey(productId));
        } catch {}
        onSent();
        return;
      }
      setErrors({ ...data.fieldErrors, form: data.error ?? "Could not send your review. Try again later." });
    } catch {
      setErrors({ form: "Could not send your review. Check your connection and try again." });
    } finally {
      setSending(false);
    }
  };

  const active = hover || rating;

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <fieldset className={styles.ratingField} aria-describedby={errors.rating ? `${uid}-rating-error` : undefined}>
        <legend className={styles.label}>Your rating</legend>
        <div className={styles.starPicker} onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((value) => (
            <label key={value} className={styles.starOption} onMouseEnter={() => setHover(value)}>
              <input
                type="radio"
                name={`${uid}-rating`}
                value={value}
                checked={rating === value}
                onChange={() => {
                  setRating(value);
                  setErrors((current) => ({ ...current, rating: undefined }));
                }}
                className="sr-only"
              />
              <Star
                size={26}
                strokeWidth={1.5}
                aria-hidden="true"
                className={value <= active ? styles.starOn : styles.starOff}
                fill={value <= active ? "currentColor" : "none"}
              />
              <span className="sr-only">{value} {value === 1 ? "star" : "stars"}, {RATING_WORDS[value]}</span>
            </label>
          ))}
          <span className={styles.ratingWord} aria-hidden="true">{RATING_WORDS[active]}</span>
        </div>
        {errors.rating ? <p id={`${uid}-rating-error`} className={styles.error}>{errors.rating}</p> : null}
      </fieldset>

      <div className={styles.field}>
        <label htmlFor={`${uid}-title`} className={styles.label}>
          Title <span className={styles.optional}>(optional)</span>
        </label>
        <input
          id={`${uid}-title`}
          className={styles.input}
          value={title}
          placeholder={isNewDesign ? "Give your review a title" : undefined}
          maxLength={REVIEW_TITLE_MAX}
          onChange={(e) => setTitle(e.target.value)}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? `${uid}-title-error` : undefined}
        />
        {errors.title ? <p id={`${uid}-title-error`} className={styles.error}>{errors.title}</p> : null}
      </div>

      <div className={styles.field}>
        <label htmlFor={`${uid}-body`} className={styles.label}>Your review</label>
        <textarea
          id={`${uid}-body`}
          className={styles.textarea}
          value={body}
          placeholder={isNewDesign ? "Start writing here" : undefined}
          rows={5}
          maxLength={REVIEW_BODY_MAX}
          onChange={(e) => {
            setBody(e.target.value);
            if (errors.body && e.target.value.trim().length >= REVIEW_BODY_MIN) setErrors((c) => ({ ...c, body: undefined }));
          }}
          aria-invalid={Boolean(errors.body)}
          aria-describedby={`${uid}-body-hint${errors.body ? ` ${uid}-body-error` : ""}`}
        />
        <p id={`${uid}-body-hint`} className={styles.hint}>
          How is the quality, size and finish? {body.length}/{REVIEW_BODY_MAX}
        </p>
        {errors.body ? <p id={`${uid}-body-error`} className={styles.error}>{errors.body}</p> : null}
      </div>

      {errors.form ? <p className={styles.error} role="alert">{errors.form}</p> : null}

      <div className={styles.actions}>
        <button type="submit" className={styles.submit} disabled={sending} aria-busy={sending}>
          {sending ? "Sending…" : isNewDesign ? "Submit review" : "Send review"}
        </button>
        <button type="button" className={styles.cancel} onClick={onCancel} disabled={sending}>
          {isNewDesign ? "Cancel review" : "Cancel"}
        </button>
      </div>
      <p className={styles.hint}>
        {signInHref ? "You will sign in before it is sent, and your review will be kept. " : ""}Reviews are checked by our team before they appear.
      </p>
    </form>
  );
}

/** Read-only stars; fills to the nearest half for averages. */
function Stars({ rating, size, label }: { rating: number; size: number; label?: string }) {
  const rounded = Math.round(rating * 2) / 2;
  return (
    <span className={styles.stars} role="img" aria-label={label ?? `${rating.toFixed(1).replace(/\.0$/, "")} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = rounded >= i ? 1 : rounded >= i - 0.5 ? 0.5 : 0;
        return (
          <span key={i} className={styles.starSlot} style={{ width: size, height: size }}>
            <Star size={size} strokeWidth={1.5} className={styles.starOff} aria-hidden="true" />
            {fill ? (
              <span className={styles.starFill} style={{ width: `${fill * 100}%` }}>
                <Star size={size} strokeWidth={1.5} className={styles.starOn} fill="currentColor" aria-hidden="true" />
              </span>
            ) : null}
          </span>
        );
      })}
    </span>
  );
}
