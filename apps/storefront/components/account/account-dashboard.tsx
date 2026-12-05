import { ChevronDown, Heart, MapPin, Package, UserRound } from "lucide-react";
import Link from "next/link";
import type { AccountData, AccountOrder } from "@/lib/account-data";
import { PasswordForm, ProfileForm, SignOutButton } from "./account-dashboard-client";
import styles from "./dashboard.module.css";
import { formatRs } from "@/lib/money";

export type AccountTab = "orders" | "wishlist" | "addresses" | "profile";
export const ACCOUNT_TABS: AccountTab[] = ["orders", "wishlist", "addresses", "profile"];

const money = (amount: number, currency = "PKR") => formatRs(amount, currency);

const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Karachi" });

const monthYear = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "Asia/Karachi" });

const RAIL = ["Placed", "Confirmed", "Shipped", "Delivered"] as const;

/** Where an order sits on the four-step delivery rail; null when it left the rail. */
const STATUS: Record<string, { label: string; step: number | null }> = {
  pending: { label: "Order placed", step: 0 },
  paid: { label: "Payment received", step: 1 },
  processing: { label: "Being prepared", step: 1 },
  shipped: { label: "On its way", step: 2 },
  fulfilled: { label: "On its way", step: 2 },
  delivered: { label: "Delivered", step: 3 },
  cancelled: { label: "Cancelled", step: null },
  refunded: { label: "Refunded", step: null },
  returned: { label: "Returned", step: null },
};

const NAV: { tab: AccountTab; label: string; Icon: typeof Package }[] = [
  { tab: "orders", label: "Orders", Icon: Package },
  { tab: "wishlist", label: "Wishlist", Icon: Heart },
  { tab: "addresses", label: "Addresses", Icon: MapPin },
  { tab: "profile", label: "Profile", Icon: UserRound },
];

export function AccountDashboard({ data, tab }: { data: AccountData; tab: AccountTab }) {
  const { profile } = data;
  const counts: Partial<Record<AccountTab, number>> = {
    orders: data.orders.length,
    wishlist: data.wishlist.length,
    addresses: data.addresses.length,
  };

  return (
    <div className={styles.page}>
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <span>Account</span>
      </nav>

      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.monogram} aria-hidden="true">
            {(profile.fullName || profile.email || "A")[0].toUpperCase()}
          </div>
          <div>
            <h1 className={styles.title}>{profile.fullName || "My account"}</h1>
            <p className={styles.meta}>
              <span>{profile.email}</span>
              <span>Customer since {monthYear(profile.memberSince)}</span>
            </p>
          </div>
        </div>
        <SignOutButton className={styles.signOut} />
      </header>

      <div className={styles.layout}>
        <nav className={styles.nav} aria-label="Account sections">
          {NAV.map(({ tab: t, label, Icon }) => (
            <Link
              key={t}
              href={t === "orders" ? "/account" : `/account?tab=${t}`}
              className={styles.navLink}
              aria-current={tab === t ? "page" : undefined}
              scroll={false}
            >
              <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
              {label}
              {counts[t] !== undefined ? <span className={styles.navCount}>{counts[t]}</span> : null}
            </Link>
          ))}
        </nav>

        <section className={styles.panel} key={tab} aria-labelledby="account-panel-title">
          {tab === "orders" ? <OrdersPanel orders={data.orders} /> : null}
          {tab === "wishlist" ? <WishlistPanel data={data} /> : null}
          {tab === "addresses" ? <AddressesPanel data={data} /> : null}
          {tab === "profile" ? <ProfilePanel data={data} /> : null}
        </section>
      </div>
    </div>
  );
}

function PanelHead({ title, note }: { title: string; note?: string }) {
  return (
    <div className={styles.panelHead}>
      <h2 id="account-panel-title" className={styles.panelTitle}>{title}</h2>
      {note ? <p className={styles.panelNote}>{note}</p> : null}
    </div>
  );
}

function Empty({ title, body, href, cta }: { title: string; body: string; href: string; cta: string }) {
  return (
    <div className={styles.empty}>
      <h3>{title}</h3>
      <p>{body}</p>
      <Link href={href} className={styles.emptyLink}>{cta}</Link>
    </div>
  );
}

function OrdersPanel({ orders }: { orders: AccountOrder[] }) {
  if (!orders.length) {
    return (
      <>
        <PanelHead title="Orders" />
        <Empty
          title="No orders yet"
          body="When you place an order while signed in, it appears here with its delivery progress."
          href="/collections/new-in"
          cta="Shop new in"
        />
      </>
    );
  }

  const active = orders.filter((o) => ["pending", "paid", "processing", "shipped", "fulfilled"].includes(o.status)).length;
  const delivered = orders.filter((o) => o.status === "delivered").length;
  const note = [
    `${orders.length} ${orders.length === 1 ? "order" : "orders"}`,
    active ? `${active} in progress` : null,
    delivered ? `${delivered} delivered` : null,
  ].filter(Boolean).join(" · ");

  return (
    <>
      <PanelHead title="Orders" note={note} />

      <div className={styles.tableWrap}>
        <div className={styles.tableHead}>
          <span>Order</span>
          <span>Date</span>
          <span>Items</span>
          <span>Total</span>
          <span>Status</span>
          <span />
        </div>
        <ol className={styles.tableBody}>
          {orders.map((order) => <OrderRow key={order.id} order={order} />)}
        </ol>
      </div>
    </>
  );
}

function OrderRow({ order }: { order: AccountOrder }) {
  const status = STATUS[order.status] ?? { label: order.status, step: 0 };

  const tone =
    ["cancelled", "refunded", "returned"].includes(order.status) ? styles.toneClosed :
    order.status === "delivered" ? styles.toneDone :
    styles.toneLive;

  return (
    <li>
      <details className={styles.orderDetails}>
        <summary className={styles.tableRow}>
          <span className={styles.tableOrderNum}>{order.number}</span>
          <span className={styles.tableDate}>{longDate(order.createdAt)}</span>
          <span className={styles.tableItems}>{order.itemCount}</span>
          <span className={styles.tableTotal}>{money(order.total, order.currency)}</span>
          <span className={`${styles.badge} ${tone}`}>{status.label}</span>
          <ChevronDown size={16} strokeWidth={1.5} className={styles.rowChevron} aria-hidden="true" />
        </summary>
        {order.items.length ? (
          <div className={styles.expandDetail}>
            {status.step !== null ? (
              <ol className={styles.rail} aria-label={`Delivery progress: ${RAIL[status.step]}`}>
                {RAIL.map((label, i) => (
                  <li
                    key={label}
                    className={`${styles.railStep} ${i < status.step! ? styles.railDone : ""} ${i === status.step ? styles.railCurrent : ""}`}
                    aria-current={i === status.step ? "step" : undefined}
                  >
                    {label}
                  </li>
                ))}
              </ol>
            ) : null}
            <ul className={styles.lines}>
              {order.items.map((item, i) => (
                <li key={`${item.title}-${i}`} className={styles.line}>
                  <span className={styles.lineThumb}>
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- catalogue images come from several hosts
                      <img src={item.imageUrl} alt="" loading="lazy" />
                    ) : null}
                  </span>
                  <span className={styles.lineText}>
                    <span className={styles.lineName}>{item.title}</span>
                    <span className={styles.lineVariant}>
                      {item.variant && item.variant !== item.title ? `${item.variant} · ` : ""}Qty {item.quantity}
                    </span>
                  </span>
                  <span className={styles.linePrice}>{money(item.unitPrice * item.quantity, order.currency)}</span>
                </li>
              ))}
            </ul>
            <div className={styles.orderFoot}>
              <span>Total <strong>{money(order.total, order.currency)}</strong></span>
              <Link href={`/pages/track-order?order=${encodeURIComponent(order.number)}`} className={styles.trackLink}>Track delivery</Link>
            </div>
          </div>
        ) : null}
      </details>
    </li>
  );
}

function WishlistPanel({ data }: { data: AccountData }) {
  if (!data.wishlist.length) {
    return (
      <>
        <PanelHead title="Wishlist" />
        <Empty
          title="Nothing saved yet"
          body="Pieces you save to your wishlist will be kept here, ready for when you come back."
          href="/collections/new-in"
          cta="Browse new in"
        />
      </>
    );
  }
  return (
    <>
      <PanelHead title="Wishlist" note={`${data.wishlist.length} saved`} />
      <ul className={styles.wishGrid}>
        {data.wishlist.map((w) => (
          <li key={w.slug}>
            <Link href={`/products/${w.slug}`} className={styles.wish}>
              <div className={styles.wishImage}>
                {w.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- catalogue images come from several hosts
                  <img src={w.imageUrl} alt={w.name} loading="lazy" />
                ) : null}
              </div>
              <p className={styles.wishName}>{w.name}</p>
              <p className={styles.wishPrice}>{money(w.price, w.currency)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function AddressesPanel({ data }: { data: AccountData }) {
  if (!data.addresses.length) {
    return (
      <>
        <PanelHead title="Addresses" />
        <Empty
          title="No addresses yet"
          body="The delivery address from your first order is kept here so you can see where things were sent."
          href="/collections/new-in"
          cta="Start shopping"
        />
      </>
    );
  }
  return (
    <>
      <PanelHead title="Addresses" />
      <ul className={styles.addressGrid}>
        {data.addresses.map((a) => (
          <li key={a.key} className={styles.address}>
            <p className={styles.addressName}>
              {a.fullName}
              {a.isDefault ? <span className={styles.addressTag}>Default</span> : a.fromOrder ? <span className={styles.addressTag}>Used on an order</span> : null}
            </p>
            {a.lines.map((line) => <p key={line}>{line}</p>)}
            {a.phone ? <p className={styles.addressPhone}>{a.phone}</p> : null}
          </li>
        ))}
      </ul>
    </>
  );
}

function ProfilePanel({ data }: { data: AccountData }) {
  return (
    <>
      <PanelHead title="Profile" />
      <div className={styles.profile}>
        <ProfileForm profile={data.profile} />
        <PasswordForm />
      </div>
    </>
  );
}
