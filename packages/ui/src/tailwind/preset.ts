/**
 * Tailwind CSS Preset untuk tema Tactical HUD Sangsakala
 * Mengacu pada RECODE_MASTER_PLAN.md §6.3
 */
export const sangsakalaTailwindPreset = {
  theme: {
    extend: {
      colors: {
        hud: {
          bg: "#0B0F17",
          card: "#111827",
          border: "#1F2937",
          live: "#10B981", // Emerald 500
          running: "#F59E0B", // Amber 500
          miss: "#F43F5E", // Rose 500
          bullseye: "#6366F1", // Indigo 500
        },
      },
      borderRadius: {
        chamfer: "4px",
      },
    },
  },
};
