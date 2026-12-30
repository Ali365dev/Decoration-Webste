"use client";

import { BrandLogo } from "@/components/layout/brand-logo";
import { isNewDesign } from "@/lib/landing-design";
import Link from "next/link";
import { CheckoutSteps } from "@/components/cart/checkout-steps";
import { DeliveryEstimate } from "@/components/product/delivery-estimate";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronDown, Copy, FileText, Lock, ShoppingBag, Truck, Upload, X } from "lucide-react";
import { useCart } from "@/app/cart-context";
import { CouponField } from "@/components/cart/coupon-field";
import { useCoupon } from "@/hooks/use-coupon";
import { describeLine } from "@/lib/cart-line";
import type { CheckoutPrefill } from "@/lib/checkout-prefill";
import { deliveryFee, formatRs, FREE_DELIVERY_THRESHOLD } from "@/lib/money";
import { CITIES, PROVINCES } from "@/lib/pakistan";
import { PAYMENT_METHODS, isMethodAvailable, type PaymentConfig, type PaymentMethod, type PaymentMethodCfg } from "@/lib/payment-config";
import { DELIVERY_TIME } from "@/lib/store-facts";
import s from "./checkout.module.css";

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cod: "Cash on delivery",
  bank: "Bank transfer",
  jazzcash: "JazzCash",
  easypaisa: "Easypaisa",
};
const PAYMENT_HINTS: Record<PaymentMethod, string> = {
  cod: "Pay the courier when it arrives",
  bank: "Transfer, then upload the receipt",
  jazzcash: "Send to our wallet, then upload",
  easypaisa: "Send to our wallet, then upload",
};

interface ContactForm { email: string; phone: string; whatsapp: string }
interface ShippingForm { fullName: string; phone: string; province: string; city: string; area: string; address: string; instructions: string }

const OTHER_CITY = "__other";

const PHONE_RE = /^(\+92|0092|0)?3\d{2}[\s-]?\d{7}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;

function newAttemptKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// ── Pieces ─────────────────────────────────────────────────────

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div className={s.field}>
      <label htmlFor={id} className={s.label}>
        {label}
        {hint && <span className={s.labelHint}>{hint}</span>}
      </label>
      {children}
      {error && <p id={`${id}-error`} className={s.errorText}>{error}</p>}
    </div>
  );
}

function Section({ step, title, children }: { step: number; title: string; children: React.ReactNode }) {
  return (
    <section className={s.section} aria-labelledby={`step-${step}`}>
      <h2 id={`step-${step}`} className={s.sectionTitle}>
        <span className={s.stepNum} aria-hidden="true">{step}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function CopyBtn({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={s.copyBtn}
      aria-label={`Copy ${label}`}
      onClick={() => {
        navigator.clipboard.writeText(value).catch(() => null);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
    >
      {copied ? <Check size={14} strokeWidth={1.5} /> : <Copy size={14} strokeWidth={1.5} />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function AccountDetails({ method, cfg, total }: { method: Exclude<PaymentMethod, "cod">; cfg: PaymentMethodCfg; total: number }) {
  const rows: { label: string; value?: string; copy?: boolean }[] = [
    { label: "Amount", value: formatRs(total) },
    ...(method === "bank" ? [{ label: "Bank", value: cfg.bankName }] : []),
    { label: "Account title", value: cfg.accountTitle },
    ...(method === "bank"
      ? [
          { label: "Account number", value: cfg.accountNumber, copy: true },
          { label: "IBAN", value: cfg.iban, copy: true },
        ]
      : [{ label: "Mobile number", value: cfg.mobileNumber, copy: true }]),
  ];
  return (
    <div className={s.accountBox}>
      <dl className={s.accountRows}>
        {rows.filter((r) => r.value).map((r) => (
          <div key={r.label} className={s.accountRow}>
            <dt>{r.label}</dt>
            <dd>
              <span className={r.copy ? s.mono : undefined}>{r.value}</span>
              {r.copy && r.value ? <CopyBtn value={r.value} label={r.label.toLowerCase()} /> : null}
            </dd>
          </div>
        ))}
      </dl>
      {cfg.instructions && <p className={s.accountNote}>{cfg.instructions}</p>}
    </div>
  );
}

function ReceiptUpload({ file, onFile, error }: { file: File | null; onFile: (f: File | null) => void; error?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const take = (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    if (!["image/jpeg", "image/png", "application/pdf"].includes(f.type)) return setLocalError("Upload a JPG, PNG or PDF");
    if (f.size > MAX_RECEIPT_BYTES) return setLocalError("The file is larger than 10 MB");
    setLocalError(null);
    onFile(f);
  };

  if (file) {
    return (
      <div className={s.fileChip}>
        <FileText size={16} strokeWidth={1.5} aria-hidden="true" />
        <span className={s.fileName}>{file.name}</span>
        <button type="button" className={s.fileRemove} onClick={() => onFile(null)} aria-label="Remove receipt">
          <X size={14} strokeWidth={1.5} />
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        id="receipt"
        className={`${s.dropzone} ${drag ? s.dropzoneActive : ""} ${error || localError ? s.dropzoneError : ""}`}
        onClick={() => ref.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files); }}
      >
        <Upload size={18} strokeWidth={1.5} aria-hidden="true" />
        <span className={s.dropTitle}>Upload payment receipt</span>
        <span className={s.dropHint}>JPG, PNG or PDF up to 10 MB</span>
      </button>
      <input ref={ref} type="file" accept="image/jpeg,image/png,application/pdf" hidden onChange={(e) => take(e.target.files)} />
      {(localError || error) && <p className={s.errorText}>{localError ?? error}</p>}
    </>
  );
}

// ── Confirmation ───────────────────────────────────────────────

type Placed = { number: string; total: number; method: PaymentMethod; email: string };

function Confirmation({ placed }: { placed: Placed }) {
  const isCod = placed.method === "cod";
  return (
    <div className={s.confirmPage}>
      <div className={s.confirm}>
        <span className={s.confirmMark} aria-hidden="true"><Check size={20} strokeWidth={2} /></span>
        <h1 className={s.confirmTitle}>Thank you, your order is in</h1>
        <p className={s.confirmLead}>
          {isCod
            ? "We will call to confirm, then dispatch within 1–2 working days. Pay the courier in cash when it arrives."
            : "We will check your payment receipt within 1–2 working hours and email you once the order is confirmed."}
        </p>

        <dl className={s.receipt}>
          <div><dt>Order number</dt><dd className={s.mono}>{placed.number}</dd></div>
          <div><dt>Payment</dt><dd>{PAYMENT_LABELS[placed.method]}</dd></div>
          <div><dt>Delivery</dt><dd>{DELIVERY_TIME}</dd></div>
          <div className={s.receiptTotal}><dt>Total</dt><dd>{formatRs(placed.total)}</dd></div>
        </dl>

        <p className={s.confirmNote}>Keep this order number. You can track the delivery with it and {placed.email}.</p>

        <div className={s.confirmActions}>
          <Link href={`/pages/track-order?order=${encodeURIComponent(placed.number)}`} className={s.primaryBtn}>Track this order</Link>
          <Link href="/" className={s.secondaryBtn}>Continue shopping</Link>
        </div>
      </div>
    </div>
  );
}

// ── Main ───────────────────────────────────────────────────────

export function CheckoutClient({ paymentConfig, prefill }: { paymentConfig: PaymentConfig; prefill: CheckoutPrefill | null }) {
  const { ready, items, subtotal, clearCart } = useCart();
  const coupon = useCoupon();
  const methods = PAYMENT_METHODS.filter((m) => isMethodAvailable(paymentConfig, m));

  const [contact, setContact] = useState<ContactForm>({ email: prefill?.email ?? "", phone: prefill?.phone ?? "", whatsapp: "" });
  const [shipping, setShipping] = useState<ShippingForm>({
    fullName: prefill?.fullName ?? "",
    phone: "",
    province: prefill?.province ?? "",
    city: prefill?.city ?? "",
    area: "",
    address: prefill?.address ?? "",
    instructions: "",
  });
  const [cityChoice, setCityChoice] = useState(() =>
    prefill?.city ? (CITIES[prefill.province]?.includes(prefill.city) ? prefill.city : OTHER_CITY) : "",
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(methods[0] ?? "cod");
  const moreRef = useRef<HTMLDetailsElement>(null);
  const [receipt, setReceipt] = useState<File | null>(null);
  const [txnId, setTxnId] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<Placed | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);

  // One key per checkout attempt: a retried or double-sent request returns the same order.
  const cartSignature = useMemo(() => items.map((i) => `${i.id}:${i.quantity}`).join("|"), [items]);
  const attemptKey = useRef<string>("");
  useEffect(() => { attemptKey.current = newAttemptKey(); }, [cartSignature, paymentMethod]);

  const shippingFee = deliveryFee(subtotal);
  const { discount } = coupon;
  const total = subtotal + shippingFee - discount;
  const itemCount = items.reduce((n, i) => n + i.quantity, 0);
  const cities = shipping.province ? (CITIES[shipping.province] ?? []) : [];

  const fieldProps = (key: string, extra = "") => ({
    className: `${s.input} ${extra} ${errors[key] ? s.inputError : ""}`,
    "aria-invalid": Boolean(errors[key]),
    "aria-describedby": errors[key] ? `${key}-error` : undefined,
  });

  const clearError = (key: string) => setErrors((p) => (p[key] ? { ...p, [key]: "" } : p));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!EMAIL_RE.test(contact.email.trim())) e.email = "Enter an email like name@example.com";
    if (!PHONE_RE.test(contact.phone.trim())) e.phone = "Enter a valid mobile number";
    if (shipping.fullName.trim().length < 2) e.fullName = "Enter the recipient's name";
    if (shipping.address.trim().length < 5) e.address = "Enter house, street and block";
    if (!shipping.province) e.province = "Choose a province";
    if (!shipping.city.trim()) e.city = "Choose or type a city";
    if (contact.whatsapp.trim() && !PHONE_RE.test(contact.whatsapp.trim())) e.whatsapp = "Enter a valid mobile number";
    if (paymentMethod !== "cod" && !receipt) e.receipt = "Upload the receipt so we can confirm your payment";
    return Object.fromEntries(Object.entries(e).filter(([, v]) => v));
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (loading) return;
    setApiError(null);
    const e = validate();
    if (Object.keys(e).length) {
      setErrors(e);
      const first = Object.keys(e)[0];
      // This field sits in the closed optional part; open it so the error can be seen.
      if (e.whatsapp && moreRef.current) moreRef.current.open = true;
      document.getElementById(first)?.focus();
      return;
    }
    setLoading(true);
    try {
      let receiptPath: string | null = null;
      if (receipt && paymentMethod !== "cod") {
        const form = new FormData();
        form.append("file", receipt);
        const up = await fetch("/api/upload/receipt", { method: "POST", body: form });
        const upData = await up.json().catch(() => ({}));
        if (!up.ok) {
          setErrors((p) => ({ ...p, receipt: upData?.error ?? "The receipt could not be uploaded. Try again." }));
          return;
        }
        receiptPath = upData.path ?? upData.url;
      }

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contact: { ...contact, email: contact.email.trim() },
          shipping,
          paymentMethod,
          items: items.map((i) => ({ id: i.id, slug: i.slug, name: i.name, price: i.price, quantity: i.quantity, imageUrl: i.imageUrl ?? null, size: i.size, addons: i.addons ?? [] })),
          couponCode: coupon.coupon?.code ?? "",
          discount,
          receiptPath,
          transactionId: paymentMethod === "cod" ? "" : txnId.trim(),
          idempotencyKey: attemptKey.current,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setApiError(data?.error ?? "We could not place your order. Please try again.");
        return;
      }
      setPlaced({ number: data.orderNumber, total: typeof data.total === "number" ? data.total : total, method: paymentMethod, email: contact.email.trim() });
      clearCart();
      window.scrollTo({ top: 0 });
    } catch {
      setApiError("Your connection dropped. Check it and place the order again, you will not be charged twice.");
    } finally {
      setLoading(false);
    }
  };

  if (placed) return <Confirmation placed={placed} />;

  const header = (
    <header className={s.topBar}>
      <Link href="/" aria-label="Dec Walls home">
        {isNewDesign ? (
          <BrandLogo className="text-[24px] text-ink" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/home/logo.svg" alt="Dec Walls" className={s.logo} />
        )}
      </Link>
      <CheckoutSteps current="details" />
      <Link href="/cart" className={s.backLink}>
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden="true" />
        Back to bag
      </Link>
    </header>
  );

  if (!ready) return <div className={s.page} aria-busy="true">{header}</div>;

  if (items.length === 0) {
    return (
      <div className={s.page}>
        {header}
        <div className={s.emptyWrap}>
          <ShoppingBag size={24} strokeWidth={1.5} aria-hidden="true" />
          <h1 className={s.emptyTitle}>There is nothing to check out</h1>
          <p>Add a few pieces to your bag first.</p>
          <Link href="/collections/new-in" className={s.primaryBtn}>Shop new in</Link>
        </div>
      </div>
    );
  }

  // Shown twice, folded on phones and beside the form on desktop, so the field needs its own id in each.
  const summary = (couponId: string) => (
    <>
      <ul className={s.lines}>
        {items.map((item) => (
          <li key={item.id} className={s.line}>
            <div className={s.lineThumb}>
              {item.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.imageUrl} alt="" />
              )}
            </div>
            <div className={s.lineText}>
              <p className={s.lineName}>{item.name}</p>
              <p className={s.lineMeta}>
                {describeLine(item.size, item.addons) ? `${describeLine(item.size, item.addons)} · ` : ""}Qty {item.quantity}
              </p>
            </div>
            <span className={s.linePrice}>{formatRs(item.price * item.quantity)}</span>
          </li>
        ))}
      </ul>

      <div className={s.couponBlock}><CouponField coupon={coupon} id={couponId} /></div>

      <dl className={s.totals}>
        <div><dt>Subtotal</dt><dd>{formatRs(subtotal)}</dd></div>
        {discount > 0 && <div><dt>Discount</dt><dd>−{formatRs(discount)}</dd></div>}
        <div>
          <dt>Delivery</dt>
          <dd>{shippingFee === 0 ? "Free" : formatRs(shippingFee)}</dd>
        </div>
        <div className={s.grandTotal}><dt>Total</dt><dd>{formatRs(total)}</dd></div>
      </dl>
      <p className={s.arrival}>
        <Truck size={16} strokeWidth={1.5} aria-hidden="true" />
        <DeliveryEstimate />
      </p>
      {shippingFee > 0 && (
        <p className={s.freeNote}>Add {formatRs(FREE_DELIVERY_THRESHOLD - subtotal)} more for free delivery</p>
      )}
    </>
  );

  return (
    <div className={s.page}>
      {header}

      <div className={s.mobileSummary}>
        <button type="button" className={s.mobileToggle} onClick={() => setSummaryOpen((v) => !v)} aria-expanded={summaryOpen}>
          <span>
            {summaryOpen ? "Hide" : "Show"} order summary · {itemCount} {itemCount === 1 ? "piece" : "pieces"}
            <ChevronDown size={16} strokeWidth={1.5} className={summaryOpen ? s.chevronOpen : s.chevron} aria-hidden="true" />
          </span>
          <span className={s.mobileTotal}>{formatRs(total)}</span>
        </button>
        {summaryOpen && <div className={s.mobileSummaryBody}>{summary("coupon-mobile")}</div>}
      </div>

      <div className={s.layout}>
        <form className={s.form} onSubmit={handleSubmit} noValidate>
          <h1 className={s.pageTitle}>Checkout</h1>

          <Section step={1} title="Contact">
            <p className={s.accountLine}>
              {prefill ? (
                <>Signed in as {prefill.email}</>
              ) : (
                <><Link href="/account">Sign in</Link> to fill in your saved details, or carry on as a guest.</>
              )}
            </p>
            <div className={s.row2}>
              <Field id="email" label="Email" error={errors.email}>
                <input id="email" type="email" autoComplete="email" inputMode="email" placeholder="name@example.com" value={contact.email} {...fieldProps("email")} onChange={(e) => { setContact((p) => ({ ...p, email: e.target.value })); clearError("email"); }} />
              </Field>
              <Field id="phone" label="Mobile number" error={errors.phone}>
                <input id="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="0300 1234567" value={contact.phone} {...fieldProps("phone")} onChange={(e) => { setContact((p) => ({ ...p, phone: e.target.value })); clearError("phone"); }} />
              </Field>
            </div>
          </Section>

          <Section step={2} title="Delivery address">
            <Field id="fullName" label="Full name" error={errors.fullName}>
              <input id="fullName" type="text" autoComplete="name" value={shipping.fullName} {...fieldProps("fullName")} onChange={(e) => { setShipping((p) => ({ ...p, fullName: e.target.value })); clearError("fullName"); }} />
            </Field>
            <Field id="address" label="Address" error={errors.address}>
              <input id="address" type="text" autoComplete="street-address" placeholder="House, street, block, area" value={shipping.address} {...fieldProps("address")} onChange={(e) => { setShipping((p) => ({ ...p, address: e.target.value })); clearError("address"); }} />
            </Field>
            <div className={s.row2}>
              <Field id="province" label="Province" error={errors.province}>
                <div className={s.selectWrap}>
                  <select id="province" autoComplete="address-level1" value={shipping.province} {...fieldProps("province", s.select)} onChange={(e) => { setShipping((p) => ({ ...p, province: e.target.value, city: "" })); setCityChoice(""); clearError("province"); }}>
                    <option value="">Choose province</option>
                    {PROVINCES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                  </select>
                  <ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" />
                </div>
              </Field>
              <Field id="city" label="City" error={errors.city}>
                {cities.length > 0 && cityChoice !== OTHER_CITY ? (
                  <div className={s.selectWrap}>
                    <select id="city" autoComplete="address-level2" value={cityChoice} {...fieldProps("city", s.select)} onChange={(e) => { const v = e.target.value; setCityChoice(v); setShipping((p) => ({ ...p, city: v === OTHER_CITY ? "" : v })); clearError("city"); }}>
                      <option value="">Choose city</option>
                      {cities.map((c) => <option key={c} value={c}>{c}</option>)}
                      <option value={OTHER_CITY}>Another city</option>
                    </select>
                    <ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" />
                  </div>
                ) : (
                  <input id="city" type="text" autoComplete="address-level2" disabled={!shipping.province} placeholder={shipping.province ? "Type your city" : "Choose a province first"} value={shipping.city} {...fieldProps("city")} onChange={(e) => { setShipping((p) => ({ ...p, city: e.target.value })); clearError("city"); }} />
                )}
              </Field>
            </div>

            <details ref={moreRef} className={s.more}>
              <summary>
                Add a courier note, WhatsApp or second phone
                <ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" />
              </summary>
              <div className={s.moreBody}>
                <Field id="instructions" label="Note for the courier" hint="Optional">
                  <textarea id="instructions" className={`${s.input} ${s.textarea}`} placeholder="Nearby landmark, best time to call" value={shipping.instructions} onChange={(e) => setShipping((p) => ({ ...p, instructions: e.target.value }))} />
                </Field>
                <div className={s.row2}>
                  <Field id="whatsapp" label="WhatsApp" hint="Optional" error={errors.whatsapp}>
                    <input id="whatsapp" type="tel" inputMode="tel" placeholder="If different from mobile" value={contact.whatsapp} {...fieldProps("whatsapp")} onChange={(e) => { setContact((p) => ({ ...p, whatsapp: e.target.value })); clearError("whatsapp"); }} />
                  </Field>
                  <Field id="shipPhone" label="Phone for the courier" hint="Optional">
                    <input id="shipPhone" type="tel" inputMode="tel" className={s.input} placeholder="If different from mobile" value={shipping.phone} onChange={(e) => setShipping((p) => ({ ...p, phone: e.target.value }))} />
                  </Field>
                </div>
              </div>
            </details>

            <div className={s.deliveryLine}>
              <div>
                <p className={s.deliveryName}>Standard delivery</p>
                <p className={s.deliveryMeta}>{DELIVERY_TIME} across Pakistan</p>
              </div>
              <span className={s.deliveryPrice}>{shippingFee === 0 ? "Free" : formatRs(shippingFee)}</span>
            </div>
          </Section>

          <Section step={3} title="Payment">
            {methods.length === 0 && <p className={s.apiError} role="alert">We cannot take payments right now. Please <Link href="/pages/contact">contact us</Link> to order.</p>}
            <div className={`${s.methods} ${methods.length === 1 ? s.methodsSingle : ""}`} role="radiogroup" aria-label="Payment method">
              {methods.map((m) => (
                <label key={m} className={`${s.method} ${paymentMethod === m ? s.methodActive : ""}`}>
                  <input type="radio" name="payment" value={m} checked={paymentMethod === m} onChange={() => { setPaymentMethod(m); clearError("receipt"); }} className={s.radio} />
                  <span className={s.methodText}>
                    <span className={s.methodName}>{PAYMENT_LABELS[m]}</span>
                    <span className={s.methodHint}>{PAYMENT_HINTS[m]}</span>
                  </span>
                </label>
              ))}
            </div>

            {methods.length === 0 ? null : paymentMethod === "cod" ? (
              <p className={s.codNote}>Pay {formatRs(total)} in cash when the courier hands over the parcel.</p>
            ) : (
              <div className={s.transfer}>
                <AccountDetails method={paymentMethod} cfg={paymentConfig[paymentMethod]} total={total} />
                <ReceiptUpload file={receipt} onFile={(f) => { setReceipt(f); clearError("receipt"); }} error={errors.receipt} />
                <Field id="txn" label="Transaction ID" hint="Optional">
                  <input id="txn" type="text" className={s.input} placeholder="From your bank or wallet app" value={txnId} onChange={(e) => setTxnId(e.target.value)} />
                </Field>
              </div>
            )}
          </Section>

          {apiError && <p className={s.apiError} role="alert">{apiError}</p>}

          <button type="submit" className={s.placeBtn} disabled={loading || methods.length === 0}>
            {loading ? (
              <><span className={s.spinner} aria-hidden="true" />Placing order</>
            ) : (
              <><Lock size={16} strokeWidth={1.5} aria-hidden="true" />Place order · {formatRs(total)}</>
            )}
          </button>
          <p className={s.formNote}>Your details are used only to deliver this order and contact you about it.</p>
        </form>

        <aside className={s.side} aria-label="Order summary">
          <div className={s.sideInner}>
            <h2 className={s.sideTitle}>Order summary</h2>
            {summary("coupon")}
          </div>
        </aside>
      </div>
    </div>
  );
}
