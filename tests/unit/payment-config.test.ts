import { describe, expect, it } from "vitest";
import { isMethodAvailable, publicPaymentConfig } from "../../apps/storefront/lib/payment-config";

describe("payment methods shown to shoppers", () => {
  it("hides the sample accounts, however they are spaced", () => {
    const config = publicPaymentConfig({
      cod: { enabled: true },
      bank: { enabled: true, accountNumber: "02601 0101010 7", iban: "PK36 MEZN 0001 2601 0101 0107" },
      jazzcash: { enabled: true, mobileNumber: "03001234567" },
      easypaisa: { enabled: true, mobileNumber: "+92 345 7654321" },
    });
    expect(config.cod.enabled).toBe(true);
    for (const m of ["bank", "jazzcash", "easypaisa"] as const) expect(config[m]).toEqual({ enabled: false });
  });
  it("shows real accounts", () => {
    const config = publicPaymentConfig({ bank: { enabled: true, iban: "PK11HABB0000111122223333" }, jazzcash: { enabled: true, mobileNumber: "0311 9998877" } });
    expect(isMethodAvailable(config, "bank")).toBe(true);
    expect(isMethodAvailable(config, "jazzcash")).toBe(true);
  });
  it("hides a bank whose IBAN is real but account number is still the sample", () =>
    expect(publicPaymentConfig({ bank: { enabled: true, iban: "PK11HABB0000111122223333", accountNumber: "02601-0101010-7" } }).bank.enabled).toBe(false));
  it("hides a method with no account number, or one switched off", () => {
    const config = publicPaymentConfig({ bank: { enabled: true }, jazzcash: { enabled: false, mobileNumber: "0311 9998877" } });
    expect(isMethodAvailable(config, "bank")).toBe(false);
    expect(isMethodAvailable(config, "jazzcash")).toBe(false);
  });
  it("falls back to cash on delivery when nothing is saved", () => {
    expect(isMethodAvailable(publicPaymentConfig(null), "cod")).toBe(true);
    expect(isMethodAvailable(publicPaymentConfig(null), "bank")).toBe(false);
  });
  it("offers dummy accounts only when asked, and says not to pay them", () => {
    const saved = { bank: { enabled: true, accountNumber: "02601-0101010-7" }, jazzcash: { enabled: false }, easypaisa: { enabled: true, mobileNumber: "0311 9998877" } };
    const config = publicPaymentConfig(saved, { testAccounts: true });
    expect(config.bank.enabled).toBe(true);
    expect(config.bank.instructions).toMatch(/do not send money/i);
    expect(config.jazzcash).toEqual({ enabled: false });
    expect(config.easypaisa.mobileNumber).toBe("0311 9998877");
    expect(publicPaymentConfig(saved).bank).toEqual({ enabled: false });
  });
  it("respects cash on delivery being switched off", () =>
    expect(isMethodAvailable(publicPaymentConfig({ cod: { enabled: false } }), "cod")).toBe(false));
});
