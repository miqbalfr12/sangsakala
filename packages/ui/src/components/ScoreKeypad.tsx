import { targetFaceRegistry } from "@sangsakala/fespati-engine";
import { TargetFaceType } from "@sangsakala/types";

export interface RenderedKeypadButton {
  value: string;
  label: string;
  title: string;
  className: string;
  isSpecial?: boolean;
}

/**
 * Menghasilkan konfigurasi tombol keypad yang siap di-render
 * berdasarkan jenis target face dari fespati-engine
 */
export function getKeypadButtons(
  targetFaceType?: TargetFaceType | string | null
): RenderedKeypadButton[] {
  const strategy = targetFaceRegistry.get(targetFaceType);
  const configs = strategy.getKeypadConfig();

  return configs.map((btn) => {
    let className =
      "bg-gray-800 hover:bg-gray-700 active:bg-gray-600 text-gray-100 font-bold border-gray-700";

    if (btn.color === "accent") {
      className =
        "bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-black border-indigo-500 shadow-sm";
    } else if (btn.color === "danger") {
      className =
        "bg-red-950/70 hover:bg-red-900 active:bg-red-800 text-red-300 font-bold border-red-800/60";
    }

    return {
      value: btn.key,
      label: btn.label,
      title: `Input nilai ${btn.label}`,
      className,
      isSpecial: btn.isSpecial,
    };
  });
}

export interface ScoreKeypadProps {
  targetFaceType?: TargetFaceType | string | null;
  onKeyPress: (key: string) => void;
  disabled?: boolean;
  className?: string;
  showControlButtons?: boolean;
}

/**
 * Komponen Keypad Layar Sentuh Dinamis Sangsakala
 * Mengacu pada RECODE_MASTER_PLAN.md §6.3
 */
export function ScoreKeypad({
  targetFaceType = "RING_6",
  onKeyPress,
  disabled = false,
  className = "",
  showControlButtons = true,
}: ScoreKeypadProps) {
  const buttons = getKeypadButtons(targetFaceType);
  const isLargeGrid = buttons.length > 8; // Misal Mega Mendung (1..10)

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {/* Grid Tombol Skor Utama */}
      <div
        className={`grid gap-2 ${
          isLargeGrid ? "grid-cols-5" : "grid-cols-4"
        }`}
      >
        {buttons.map((btn) => (
          <button
            key={btn.value}
            type="button"
            disabled={disabled}
            onClick={() => onKeyPress(btn.value)}
            title={btn.title}
            className={`${btn.className} py-3.5 rounded-xl shadow-sm transition-all border transform active:scale-95 flex items-center justify-center disabled:opacity-50 disabled:pointer-events-none`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Tombol Kontrol (Hapus & Kosongkan) */}
      {showControlButtons && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onKeyPress("DEL")}
            className="bg-red-950/60 hover:bg-red-900/80 active:bg-red-800 text-red-300 text-sm font-bold py-2.5 rounded-lg border border-red-800/60 flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            ⌫ Hapus (DEL)
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onKeyPress("CLR")}
            className="bg-gray-800 hover:bg-gray-700 active:bg-gray-600 text-gray-300 text-sm font-bold py-2.5 rounded-lg border border-gray-700 transition-colors disabled:opacity-50"
          >
            Kosongkan (CLR)
          </button>
        </div>
      )}
    </div>
  );
}
