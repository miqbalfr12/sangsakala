import { describe, expect, it } from "vitest";
import { getKeypadButtons, sangsakalaTailwindPreset } from "../src";

describe("@sangsakala/ui Package", () => {
  describe("getKeypadButtons Dynamic Generator", () => {
    it("menghasilkan layout tombol RING_6 (+, 6, 5, 4, 3, 2, 1, M)", () => {
      const buttons = getKeypadButtons("RING_6");
      expect(buttons).toHaveLength(8);

      const labels = buttons.map((b) => b.label);
      expect(labels).toEqual(["+", "6", "5", "4", "3", "2", "1", "M"]);

      const plusBtn = buttons.find((b) => b.value === "+");
      expect(plusBtn?.isSpecial).toBe(true);
      expect(plusBtn?.className).toContain("bg-indigo-600");

      const missBtn = buttons.find((b) => b.value === "M");
      expect(missBtn?.className).toContain("bg-red-950");
    });

    it("menghasilkan layout tombol BANDULAN (2 Kepala, 1 Badan, M Meleset)", () => {
      const buttons = getKeypadButtons("BANDULAN");
      expect(buttons).toHaveLength(3);

      const values = buttons.map((b) => b.value);
      expect(values).toEqual(["2", "1", "M"]);

      const labels = buttons.map((b) => b.label);
      expect(labels).toEqual(["2 (Merah)", "1 (Putih)", "M (Meleset)"]);
    });

    it("menghasilkan layout tombol MEGA_MENDUNG (10..1 dan M)", () => {
      const buttons = getKeypadButtons("MEGA_MENDUNG");
      expect(buttons).toHaveLength(11);
      expect(buttons[0]?.value).toBe("10");
      expect(buttons[9]?.value).toBe("1");
      expect(buttons[10]?.value).toBe("M");
    });

    it("menghasilkan layout tombol ZHAMBY (1 Hit dan M Miss)", () => {
      const buttons = getKeypadButtons("ZHAMBY");
      expect(buttons).toHaveLength(2);
      expect(buttons[0]?.value).toBe("1");
      expect(buttons[0]?.label).toBe("1 (Hit)");
      expect(buttons[1]?.value).toBe("M");
      expect(buttons[1]?.label).toBe("M (Miss)");
    });
  });

  describe("Tailwind Preset Tokens", () => {
    it("memiliki palet warna resmi Tactical HUD", () => {
      const colors = sangsakalaTailwindPreset.theme.extend.colors.hud;
      expect(colors.live).toBe("#10B981");
      expect(colors.miss).toBe("#F43F5E");
      expect(colors.bullseye).toBe("#6366F1");
      expect(colors.bg).toBe("#0B0F17");
    });
  });
});
