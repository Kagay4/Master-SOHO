import type { ReactNode } from "react";

export type IconName =
  | "home"
  | "book"
  | "target"
  | "trophy"
  | "flame"
  | "clock"
  | "arrow"
  | "check"
  | "sparkle"
  | "warning";

type IconProps = {
  name: IconName;
  className?: string;
};

export function Icon({ name, className = "size-6" }: IconProps) {
  const paths: Record<IconName, ReactNode> = {
    home: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M5 9v11h14V9M9 20v-6h6v6" />
      </>
    ),
    book: (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5z" />
        <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5z" />
      </>
    ),
    target: (
      <>
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="3" />
        <path d="m14 10 6-6m-1 0h-3m4 0v3" />
      </>
    ),
    trophy: (
      <>
        <path d="M8 4h8v5a4 4 0 0 1-8 0zM10 13v4m4-4v4M8 21h8M10 17h4" />
        <path d="M8 6H4v1a4 4 0 0 0 4 4m8-5h4v1a4 4 0 0 1-4 4" />
      </>
    ),
    flame: (
      <path d="M13.5 2.5c.4 3-1.4 4.2-2.4 5.5-.9-1.1-1.2-2.2-.9-3.5C7 6.7 5 9.3 5 12.5a7 7 0 0 0 14 0c0-4.3-2.8-7.7-5.5-10Z" />
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    check: <path d="m5 12 4 4L19 6" />,
    sparkle: (
      <>
        <path d="m12 3 1.2 3.8L17 8l-3.8 1.2L12 13l-1.2-3.8L7 8l3.8-1.2z" />
        <path d="m18.5 14 .7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7z" />
      </>
    ),
    warning: (
      <>
        <path d="M12 4 3.5 19h17z" />
        <path d="M12 9v4m0 3h.01" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

export function MenuMascot({ className = "size-20" }: { className?: string }) {
  return (
    <svg aria-label="Maskot koki MenuMaster" className={className} viewBox="0 0 120 120" role="img">
      <ellipse cx="60" cy="110" rx="34" ry="6" fill="#7D0000" opacity=".16" />
      <path
        d="M28 63C18 64 14 72 18 80c3 6 10 7 16 3"
        fill="none"
        stroke="#860100"
        strokeLinecap="round"
        strokeWidth="7"
      />
      <path
        d="M92 63c10 1 14 9 10 17-3 6-10 7-16 3"
        fill="none"
        stroke="#860100"
        strokeLinecap="round"
        strokeWidth="7"
      />
      <path
        d="M32 59c0-19 12-31 28-31s28 12 28 31v24c0 17-12 28-28 28S32 100 32 83Z"
        fill="#BD0100"
        stroke="#860100"
        strokeWidth="3"
      />
      <path d="M38 48c4-12 12-18 22-18s18 6 22 18c-13 6-31 6-44 0Z" fill="#FDEAEA" opacity=".38" />
      <path
        d="M30 35c-4-12 8-20 17-13 2-15 23-15 26 0 10-7 22 2 17 14l-4 10H34Z"
        fill="#FFFFFF"
        stroke="#860100"
        strokeLinejoin="round"
        strokeWidth="3"
      />
      <path d="M34 43h52v10H34z" fill="#FFFFFF" stroke="#860100" strokeWidth="3" />
      <circle cx="49" cy="68" r="3.5" fill="#471D1D" />
      <circle cx="71" cy="68" r="3.5" fill="#471D1D" />
      <path
        d="M51 81c5 5 13 5 18 0"
        fill="none"
        stroke="#471D1D"
        strokeLinecap="round"
        strokeWidth="3"
      />
      <circle cx="42" cy="78" r="5" fill="#FF8E8E" opacity=".65" />
      <circle cx="78" cy="78" r="5" fill="#FF8E8E" opacity=".65" />
      <path
        d="m48 96 12 8 12-8"
        fill="#FFFFFF"
        stroke="#860100"
        strokeLinejoin="round"
        strokeWidth="3"
      />
      <path d="M40 108 35 116m40-8 5 8" stroke="#860100" strokeLinecap="round" strokeWidth="6" />
    </svg>
  );
}

type ButtonProps = {
  children: ReactNode;
  onClick?: () => void;
  icon?: IconName;
  variant?: "primary" | "secondary" | "inverted";
  disabled?: boolean;
};

export function Button({
  children,
  onClick,
  icon = "arrow",
  variant = "primary",
  disabled = false,
}: ButtonProps) {
  const styles = {
    primary:
      "bg-[#BD0100] text-white shadow-[0_6px_0_#850100] hover:bg-[#AA0100] active:translate-y-1 active:shadow-[0_2px_0_#850100]",
    secondary: "bg-[#FFE6E6] text-[#A30100] hover:bg-[#FFD7D7]",
    inverted:
      "bg-white text-[#BD0100] shadow-[0_6px_0_#850100] hover:bg-[#FFF1F1] active:translate-y-1 active:shadow-[0_2px_0_#850100]",
  }[variant];

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex min-h-14 w-full items-center justify-center gap-2.5 rounded-2xl px-5 text-base font-extrabold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${styles}`}
    >
      <span>{children}</span>
      <Icon name={icon} className="size-5" />
    </button>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={`rounded-[24px] border border-[#F1D8D8] bg-white shadow-[0_8px_28px_rgba(99,0,0,0.08)] ${className}`}
    >
      {children}
    </section>
  );
}

export type Ingredient = {
  label: string;
  emoji: string;
  allergen?: boolean;
  allergenType?: string;
};

export function IngredientTile({ ingredient }: { ingredient: Ingredient }) {
  return (
    <div className="relative flex min-w-0 flex-col items-center">
      <div
        className="relative flex aspect-square w-full items-center justify-center rounded-2xl border border-[#F1D8D8] bg-[#FFF5F5] text-[30px]"
        aria-hidden="true"
      >
        {ingredient.emoji}
        {ingredient.allergen && (
          <span className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full border-2 border-white bg-[#BD0100] text-white shadow-sm">
            <Icon name="warning" className="size-3.5" />
          </span>
        )}
      </div>
      <span className="mt-2 line-clamp-2 text-center text-xs font-bold leading-tight text-[#382727]">
        {ingredient.label}
      </span>
    </div>
  );
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs font-bold">
        <span className="text-[#756666]">{label}</span>
        <span className="text-[#BD0100]">{value}%</span>
      </div>
      <div
        className="h-3 overflow-hidden rounded-full bg-[#F1DEDE]"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
      >
        <div
          className="h-full rounded-full bg-[#BD0100] transition-[width] duration-500"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

export type NavItem = {
  label: string;
  icon: IconName;
};

export function BottomNav({
  items,
  active,
  onChange,
}: {
  items: NavItem[];
  active: string;
  onChange: (label: string) => void;
}) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[430px] border-t border-[#F0D8D8] bg-white/95 px-2 pb-[max(10px,env(safe-area-inset-bottom))] pt-2 backdrop-blur-md"
    >
      <div className="grid grid-cols-4">
        {items.map((item) => {
          const selected = active === item.label;
          return (
            <button
              key={item.label}
              type="button"
              aria-current={selected ? "page" : undefined}
              onClick={() => onChange(item.label)}
              className={`flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-extrabold transition-colors ${
                selected ? "bg-[#FFE5E5] text-[#BD0100]" : "text-[#817171] hover:bg-[#FFF2F2]"
              }`}
            >
              <Icon name={item.icon} className="size-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
