import Link from "next/link";
import styles from "./checkout-steps.module.css";

const STEPS = [
  { key: "bag", label: "Bag", href: "/cart" },
  { key: "details", label: "Details", href: "/checkout" },
  { key: "done", label: "Done", href: null },
] as const;

export type CheckoutStep = (typeof STEPS)[number]["key"];

/** Bag → Details → Done, in the bag and checkout top bars. Earlier steps link back; later ones are plain text. */
export function CheckoutSteps({ current }: { current: CheckoutStep }) {
  const at = STEPS.findIndex((step) => step.key === current);
  return (
    <nav aria-label="Checkout progress" className={styles.steps}>
      <ol className={styles.list}>
        {STEPS.map((step, index) => {
          const state = index < at ? "done" : index === at ? "current" : "next";
          const label = (
            <>
              <span className={styles.dot} aria-hidden="true" />
              <span className={styles.label}>{step.label}</span>
            </>
          );
          return (
            <li key={step.key} className={`${styles.step} ${styles[state]}`}>
              {state === "done" && step.href ? (
                <Link href={step.href} className={styles.link}>{label}</Link>
              ) : (
                <span className={styles.link} aria-current={state === "current" ? "step" : undefined}>{label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
