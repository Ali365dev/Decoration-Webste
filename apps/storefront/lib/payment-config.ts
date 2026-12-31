export type PaymentMethod = "cod" | "bank" | "jazzcash" | "easypaisa";
export type PaymentMethodCfg = {
  enabled?: boolean;
  bankName?: string;
  accountTitle?: string;
  accountNumber?: string;
  iban?: string;
  mobileNumber?: string;
  instructions?: string;
};
export type PaymentConfig = Record<PaymentMethod, PaymentMethodCfg>;

/** Where the dashboard saves the payment settings (content_blocks.key). */
export const PAYMENT_CONFIG_KEY = "site.payment_config";

/** Cash first: it needs nothing set up, so it is also the fallback. */
export const PAYMENT_METHODS: PaymentMethod[] = ["cod", "bank", "jazzcash", "easypaisa"];

export const PAYMENT_NAMES: Record<PaymentMethod, string> = {
  cod: "Cash on delivery",
  bank: "Bank transfer",
  jazzcash: "JazzCash",
  easypaisa: "Easypaisa",
};

// The numbers the dashboard form starts with. They belong to nobody at Dec Walls, so a method
// that still has one must never be offered to a shopper.
const SAMPLE_NUMBERS = new Set(["0260101010107", "PK36MEZN0001260101010107", "3001234567", "3457654321"]);

const compact = (value?: string) => (value ?? "").replace(/[^a-z0-9]/gi, "").toUpperCase();
const mobile = (value?: string) => compact(value).replace(/^(0092|92|0)/, "");

function hasRealAccount(method: PaymentMethod, cfg: PaymentMethodCfg): boolean {
  if (method === "cod") return true;
  const numbers = (method === "bank" ? [compact(cfg.accountNumber), compact(cfg.iban)] : [mobile(cfg.mobileNumber)]).filter(Boolean);
  return numbers.length > 0 && !numbers.some((n) => SAMPLE_NUMBERS.has(n));
}

// Dummy accounts for trying out checkout. Only the development server offers them (see _load-config.ts).
const TEST_NOTE = "Test account for trying out checkout. Do not send money.";
const TEST_ACCOUNTS: Partial<PaymentConfig> = {
  bank: { bankName: "Test Bank", accountTitle: "Dec Walls (test)", accountNumber: "02601-0101010-7", instructions: TEST_NOTE },
  jazzcash: { accountTitle: "Dec Walls (test)", mobileNumber: "0300-1234567", instructions: TEST_NOTE },
  easypaisa: { accountTitle: "Dec Walls (test)", mobileNumber: "0345-7654321", instructions: TEST_NOTE },
};

/**
 * The saved settings as shoppers may see them: a method without a real account is switched off and its details dropped.
 * With `testAccounts`, such a method shows a dummy account instead, unless the owner switched it off.
 */
export function publicPaymentConfig(data: unknown, { testAccounts = false } = {}): PaymentConfig {
  const saved = (data && typeof data === "object" ? data : {}) as Partial<PaymentConfig>;
  const out = {} as PaymentConfig;
  for (const method of PAYMENT_METHODS) {
    const cfg = saved[method] ?? (method === "cod" ? { enabled: true } : {});
    const test = testAccounts ? TEST_ACCOUNTS[method] : undefined;
    if (cfg.enabled === false) out[method] = { enabled: false };
    else if (hasRealAccount(method, cfg)) out[method] = { ...cfg, enabled: true };
    else out[method] = test ? { ...test, enabled: true } : { enabled: false };
  }
  return out;
}

/** Which methods shoppers are offered with these saved settings, for the dashboard's labels. */
export function shownMethods(data: unknown): Record<PaymentMethod, boolean> {
  const config = publicPaymentConfig(data);
  return Object.fromEntries(PAYMENT_METHODS.map((method) => [method, isMethodAvailable(config, method)])) as Record<PaymentMethod, boolean>;
}

export function isMethodAvailable(config: PaymentConfig, method: PaymentMethod): boolean {
  return config[method]?.enabled === true;
}
