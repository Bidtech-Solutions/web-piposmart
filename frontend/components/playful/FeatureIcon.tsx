import type { LucideIcon } from "lucide-react";
import {
  ArrowUpCircle,
  BarChart3,
  BookOpen,
  Building2,
  CircleDollarSign,
  ClipboardList,
  Clock,
  Coins,
  FileText,
  Heart,
  HelpCircle,
  History,
  Layers,
  MessageCircle,
  MessageSquareText,
  MapPin,
  Package,
  QrCode,
  Radar,
  Receipt,
  ReceiptText,
  ShieldCheck,
  Shirt,
  ShoppingBasket,
  SlidersHorizontal,
  Sparkles,
  Store,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
  Video,
  Wallet,
  Zap,
} from "lucide-react";

const FEATURE_ICONS = {
  sliders: SlidersHorizontal,
  sparkles: Sparkles,
  shirt: Shirt,
  package: Package,
  trending: TrendingUp,
  receiptText: ReceiptText,
  radar: Radar,
  users: Users,
  wallet: Wallet,
  userCheck: UserCheck,
  clock: Clock,
  heart: Heart,
  dollar: CircleDollarSign,
  receipt: Receipt,
  barChart: BarChart3,
  layers: Layers,
  whatsapp: MessageSquareText,
  basket: ShoppingBasket,
  fileText: FileText,
  store: Store,
  shield: ShieldCheck,
  bookOpen: BookOpen,
  youtube: Video,
  messageCircle: MessageCircle,
  history: History,
  arrowUpCircle: ArrowUpCircle,
  zap: Zap,
  coins: Coins,
  building2: Building2,
  helpCircle: HelpCircle,
  clipboardList: ClipboardList,
  truck: Truck,
  qrCode: QrCode,
  mapPin: MapPin,
} satisfies Record<string, LucideIcon>;

export type FeatureIconKey = keyof typeof FEATURE_ICONS;

export default function FeatureIcon({
  name,
  className,
}: {
  name: FeatureIconKey;
  className?: string;
}) {
  const Icon = FEATURE_ICONS[name];
  return <Icon className={className} strokeWidth={2.2} aria-hidden="true" />;
}
