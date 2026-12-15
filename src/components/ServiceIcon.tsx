import {
  AtSign,
  Briefcase,
  Camera,
  CarFront,
  Gamepad2,
  Grid2X2,
  Loader2,
  MessageCircle,
  MessageSquare,
  Music2,
  Phone,
  Search,
  Send,
  ShoppingBag,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/format";

const ICONS: Record<string, LucideIcon> = {
  "message-square": MessageSquare,
  phone: Phone,
  "message-circle": MessageCircle,
  send: Send,
  search: Search,
  "grid-2x2": Grid2X2,
  camera: Camera,
  users: Users,
  "music-2": Music2,
  "at-sign": AtSign,
  "shopping-bag": ShoppingBag,
  "gamepad-2": Gamepad2,
  "car-front": CarFront,
  briefcase: Briefcase,
};

export function ServiceIcon({ name, color, className }: { name: string; color?: string; className?: string }) {
  const Icon = ICONS[name] || MessageSquare;
  return (
    <span
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-[12px] border border-white/10 bg-white/[0.04]",
        className,
      )}
      style={color ? { color, backgroundColor: `${color}14`, borderColor: `${color}33` } : undefined}
      aria-hidden="true"
    >
      <Icon className="size-[18px]" strokeWidth={1.9} />
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("size-4 animate-spin", className)} aria-hidden="true" />;
}
