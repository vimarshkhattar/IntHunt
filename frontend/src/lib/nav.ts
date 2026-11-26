import {
  BookOpen,
  FileUser,
  LayoutDashboard,
  MessagesSquare,
  Search,
  Columns3,
  type LucideIcon,
} from "lucide-react";

export type RouteId = "overview" | "roles" | "tracker" | "resume" | "interview" | "playbook";

export type Route = {
  id: RouteId;
  label: string;
  icon: LucideIcon;
  hint: string;
  group: "Workspace" | "Prepare";
};

export const ROUTES: Route[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, hint: "Your search at a glance", group: "Workspace" },
  { id: "roles", label: "Find roles", icon: Search, hint: "Live internship search", group: "Workspace" },
  { id: "tracker", label: "Tracker", icon: Columns3, hint: "Applications pipeline", group: "Workspace" },
  { id: "resume", label: "Resume", icon: FileUser, hint: "Upload and analyse", group: "Prepare" },
  { id: "interview", label: "Interview", icon: MessagesSquare, hint: "Practice and feedback", group: "Prepare" },
  { id: "playbook", label: "Playbook", icon: BookOpen, hint: "How to run the search", group: "Prepare" },
];

export const ROUTE_GROUPS = ["Workspace", "Prepare"] as const;

/** `#/landing` is the public marketing page; everything else is the app. */
export type Screen = { kind: "landing" } | { kind: "app"; route: RouteId };

export function screenFromHash(): Screen {
  const raw = window.location.hash.replace(/^#\/?/, "");
  if (!raw || raw === "landing" || raw === "home") return { kind: "landing" };
  const route = ROUTES.find((item) => item.id === raw);
  return route ? { kind: "app", route: route.id } : { kind: "landing" };
}

export function hashFor(screen: Screen) {
  return screen.kind === "landing" ? "#/landing" : `#/${screen.route}`;
}
