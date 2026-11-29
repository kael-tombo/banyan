import type { LucideIcon } from "lucide-react";
import {
  BarChart3, BookOpen, Coins, Bot, CalendarDays, CheckCircle2, ClipboardList, Compass, FlaskConical,
  LayoutDashboard, LayoutGrid, Lightbulb, LineChart, Link2, Megaphone, Package, PenLine, Receipt, CreditCard, RefreshCw,
  ScanSearch, Settings, Share2, ShieldCheck, Target, Users2,
} from "lucide-react";

/**
 * The app's information architecture, in one place.
 *
 * Grouped by the job it does: what needs you today, plan, distribute,
 * measure, then the context and system pages you set up once and revisit. Both the sidebar and the command palette read from here,
 * so a route can never exist in one and be missing from the other.
 */

export type NavItem = { href: string; label: string; icon: LucideIcon; keywords?: string };
/** `collapsed`: starts closed in the sidebar unless the current page is inside it. */
export type NavGroup = { label: string; items: NavItem[]; collapsed?: boolean };

export const NAV_GROUPS: NavGroup[] = [
  {
    // What needs the founder today: the overview and the one queue only a human can move.
    label: "Today",
    items: [
      { href: "/app", label: "Dashboard", icon: LayoutDashboard, keywords: "home command center overview" },
      { href: "/app/approvals", label: "Approvals", icon: CheckCircle2, keywords: "review queue gate waiting" },
      { href: "/app/organization", label: "All products", icon: LayoutGrid, keywords: "organization products portfolio compare founder overview" },
    ],
  },
  {
    label: "Plan",
    items: [
      { href: "/app/cycles", label: "Cycles", icon: RefreshCw, keywords: "complete cycle intake product url distribution run" },
      { href: "/app/goals", label: "Goals", icon: Target, keywords: "objective plan target" },
      { href: "/app/strategy", label: "Strategy", icon: Compass, keywords: "positioning messaging recommendation" },
      { href: "/app/opportunities", label: "Opportunities", icon: Lightbulb, keywords: "ideas plays growth" },
    ],
  },
  {
    label: "Distribute",
    items: [
      { href: "/app/campaigns", label: "Campaigns", icon: Megaphone, keywords: "launch campaign plan" },
      { href: "/app/content", label: "Content", icon: PenLine, keywords: "drafts posts copy" },
      { href: "/app/calendar", label: "Calendar", icon: CalendarDays, keywords: "schedule publishing" },
      { href: "/app/publishing", label: "Publishing", icon: Share2, keywords: "channels publish schedule" },
    ],
  },
  {
    label: "Measure",
    items: [
      { href: "/app/results", label: "Results", icon: BarChart3, keywords: "outcomes metrics evidence" },
      { href: "/app/analytics", label: "Analytics", icon: LineChart, keywords: "funnel visits signups" },
      { href: "/app/experiments", label: "Experiments", icon: FlaskConical, keywords: "test hypothesis learn" },
    ],
  },
  {
    label: "Context",
    collapsed: true,
    items: [
      { href: "/app/product", label: "Product profile", icon: ScanSearch, keywords: "website analysis url approve profile" },
      { href: "/app/brief", label: "Product & Audience", icon: ClipboardList, keywords: "brief profile positioning" },
      { href: "/app/audience", label: "Audience", icon: Users2, keywords: "segments people personas" },
      { href: "/app/workspace", label: "Workspace", icon: Package, keywords: "product channels profile" },
      { href: "/app/context", label: "Context", icon: BookOpen, keywords: "facts learning memory" },
    ],
  },
  {
    label: "System",
    collapsed: true,
    items: [
      { href: "/app/connections", label: "Connections", icon: Link2, keywords: "integrations socialflow credentials" },
      { href: "/app/activity", label: "Agent activity", icon: Bot, keywords: "tasks runs audit log agents" },
      { href: "/app/autonomy", label: "Autonomy", icon: ShieldCheck, keywords: "autopilot policy supervised rules mandate auto approve schedule" },
      { href: "/app/usage", label: "Model usage", icon: Receipt, keywords: "cost tokens billing" },
      { href: "/app/credits", label: "Credits", icon: Coins, keywords: "balance billing ledger spend" },
      { href: "/app/billing", label: "Plan & billing", icon: CreditCard, keywords: "pricing plan annual monthly invoice subscription" },
    ],
  },
];

export const SETTINGS_ITEM: NavItem = {
  href: "/app/settings",
  label: "Settings",
  icon: Settings,
  keywords: "account workspace preferences",
};

export type PaletteAction = NavItem & { group: string; hint?: string };

/** Every destination, flattened for search. */
export const PALETTE_DESTINATIONS: PaletteAction[] = [
  ...NAV_GROUPS.flatMap((group) =>
    group.items.map((item) => ({ ...item, group: group.label }))
  ),
  { ...SETTINGS_ITEM, group: "System" },
];

export type QuickAction = NavItem & { hint: string };

/** The verbs that usually bring someone to the palette. */
export const QUICK_ACTIONS: QuickAction[] = [
  { href: "/app/cycles/new", label: "Start a complete cycle", icon: RefreshCw, hint: "Product URL → plan → publish", keywords: "cycle intake distribution product" },
  { href: "/app/goals", label: "Set a new goal", icon: Target, hint: "One sentence is enough", keywords: "create objective" },
  { href: "/app/content/new", label: "Create content", icon: PenLine, hint: "Draft for a channel", keywords: "write new post" },
  { href: "/app/campaigns/new", label: "New campaign", icon: Megaphone, hint: "Plan a coordinated push", keywords: "create launch" },
  { href: "/app/approvals", label: "Review approvals", icon: CheckCircle2, hint: "What is waiting on you", keywords: "queue gate decisions" },
  { href: "/app/experiments", label: "Start an experiment", icon: FlaskConical, hint: "One variable at a time", keywords: "test hypothesis" },
  { href: "/app/connections", label: "Connect a channel", icon: Link2, hint: "Verify publishing access", keywords: "integrate socialflow" },
];

/** The destination that owns the current URL (longest matching route). */
export function findActiveDestination(pathname: string): PaletteAction | undefined {
  const matches = PALETTE_DESTINATIONS.filter((d) =>
    d.href === "/app" ? pathname === "/app" : pathname === d.href || pathname.startsWith(`${d.href}/`)
  );
  return matches.sort((a, b) => b.href.length - a.href.length)[0];
}

/** The group that owns the current URL, for the sidebar's open state. */
export function findActiveGroup(pathname: string): string | undefined {
  return findActiveDestination(pathname)?.group;
}

/**
 * What only a human can move. Approvals wait on a decision (fig); failed posts and
 * broken connections are things the agents cannot fix themselves (clay).
 */
export type Attention = { approvals: number; failedPosts?: number; brokenConnections?: number; spotChecks?: number };

/** The count a nav row shows, and whether it is a decision or a problem. */
export function attentionFor(href: string, a: Attention): { n: number; tone: "decision" | "problem" } | null {
  if (href === "/app/approvals" && a.approvals > 0) return { n: a.approvals, tone: "decision" };
  if (href === "/app/autonomy" && (a.spotChecks ?? 0) > 0) return { n: a.spotChecks!, tone: "decision" };
  if (href === "/app/publishing" && (a.failedPosts ?? 0) > 0) return { n: a.failedPosts!, tone: "problem" };
  if (href === "/app/connections" && (a.brokenConnections ?? 0) > 0) return { n: a.brokenConnections!, tone: "problem" };
  return null;
}
