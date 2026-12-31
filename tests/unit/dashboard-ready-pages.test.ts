import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isReadyPage } from "../../apps/dashboard/src/navigation/readyPages.js";
import navigation from "../../apps/dashboard/src/navigation/vertical/index.js";
import palette from "../../apps/dashboard/src/@core/theme/palette/index.js";
import { labelTextColor } from "../../apps/dashboard/src/@core/utils/label-text-color.js";

const links = navigation().flatMap((item: any) => (item.children ?? [item]).map((page: any) => page.path)).filter(Boolean);

describe("dashboard pages", () => {
  it("links only to pages that exist and show real data", () => {
    expect(links.length).toBeGreaterThan(20);
    for (const link of links) {
      const route = link.split("?")[0];
      expect(isReadyPage(route), route).toBe(true);
      expect([`${route}/index.js`, `${route}.js`].some((f) => existsSync(`apps/dashboard/src/pages${f}`)), route).toBe(true);
    }
  });
  it.each(["/marketing/coupons", "/shipping/zones", "/team/staff", "/settings/[tab]", "/payments/refunds", "/sales/orders/add", "/apps/chat", "/forgot-password"])("does not show %s", (route) =>
    expect(isReadyPage(route)).toBe(false));
});

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const light = (c: number[]) => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: number[], b: number[]) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
const over = (c: number[], alpha: number, bg: number[]) => c.map((v, i) => v * alpha + bg[i] * (1 - alpha));

describe("dashboard colours", () => {
  const p: any = palette("light", "default");
  const grey = rgb(p.background.default);
  it.each(["primary", "secondary", "disabled"])("%s text is readable", (name) => {
    const [r, g, b, a = 1] = p.text[name].match(/[\d.]+/g).map(Number);
    expect(contrast(over([r, g, b], a, grey), grey)).toBeGreaterThanOrEqual(4.5);
  });

  const names = ["primary", "secondary", "success", "warning", "error", "info"];
  it.each(["light", "dark"].flatMap((mode) => names.map((name) => [mode, name])))("%s %s label reads on its own tint", (mode, name) => {
    const colours: any = palette(mode, "default");
    const paper = colours.background.paper === "#FFF" ? [255, 255, 255] : rgb(colours.background.paper);
    const text = labelTextColor(colours, name).match(/\d+/g)!.map(Number);
    expect(contrast(text, over(rgb(colours[name].main), 0.12, paper))).toBeGreaterThanOrEqual(4.5);
  });
});
