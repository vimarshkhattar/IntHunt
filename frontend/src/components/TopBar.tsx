import { ChevronRight, LogOut, Menu, Moon, Sun, User } from "lucide-react";
import { useStore } from "../lib/store";
import type { Route } from "../lib/nav";
import type { Theme } from "../lib/theme";
import { Button, IconButton } from "./ui/Button";
import { Dropdown, DropdownItem, DropdownLabel, DropdownSeparator, Tooltip } from "./ui/Overlays";

export function TopBar({
  route,
  theme,
  onToggleTheme,
  onOpenMobileNav,
  onGoLanding,
  actions,
}: {
  route: Route;
  theme: Theme;
  onToggleTheme: () => void;
  onOpenMobileNav: () => void;
  onGoLanding: () => void;
  actions?: React.ReactNode;
}) {
  const { session, openAuth, signOut } = useStore();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line/12 bg-bg/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <button type="button" onClick={onOpenMobileNav} className="icon-btn -ml-1.5 lg:hidden" aria-label="Open navigation">
        <Menu size={18} />
      </button>

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-1.5 text-sm">
        <button
          type="button"
          onClick={onGoLanding}
          className="hidden shrink-0 text-fg-3 transition hover:text-fg sm:block"
        >
          Internship Hunter
        </button>
        <ChevronRight size={16} className="hidden shrink-0 text-fg-3 sm:block" />
        <span className="truncate font-medium text-fg">{route.label}</span>
        <span className="hidden truncate text-fg-3 md:block">— {route.hint}</span>
      </nav>

      {actions}

      <Tooltip content={theme === "dark" ? "Light mode" : "Dark mode"}>
        <IconButton
          label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          onClick={onToggleTheme}
          icon={theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        />
      </Tooltip>

      {session ? (
        <Dropdown
          trigger={
            <button
              type="button"
              className="flex shrink-0 items-center gap-2 rounded-lg p-1 transition hover:bg-surface-2"
              aria-label="Account menu"
            >
              <span className="grid h-7 w-7 place-items-center rounded-md border border-line/14 bg-surface-2 font-mono text-xs text-fg-2">
                {(session.user.email ?? "?").slice(0, 1)}
              </span>
            </button>
          }
        >
          <DropdownLabel>Signed in</DropdownLabel>
          <div className="truncate px-2.5 pb-2 text-base">{session.user.email}</div>
          <DropdownSeparator />
          <DropdownItem danger icon={<LogOut size={16} />} onSelect={() => void signOut()}>
            Sign out
          </DropdownItem>
        </Dropdown>
      ) : (
        <Button variant="primary" size="sm" icon={<User size={16} />} onClick={openAuth}>
          Sign in
        </Button>
      )}
    </header>
  );
}
