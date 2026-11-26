import { useState } from "react";
import { Lock, Mail } from "lucide-react";
import { isSupabaseConfigured, supabase } from "../supabaseClient";
import { useStore } from "../lib/store";
import { Button } from "./ui/Button";
import { Dialog, DialogContent } from "./ui/Overlays";

type Mode = "login" | "signup";

export function AuthDialog() {
  const { authOpen, setAuthOpen, gateMessage } = useStore();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const friendly = (message: string) => {
    const lower = message.toLowerCase();
    if (lower.includes("failed to fetch") || lower.includes("load failed")) {
      return "Could not reach Supabase. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env, then restart the dev server.";
    }
    if (lower.includes("invalid login credentials")) {
      return "That email and password combination does not match an account.";
    }
    return message || "Authentication failed. Please try again.";
  };

  const submit = async () => {
    if (!supabase) return;

    if (!email.trim() || !password) {
      setError("Enter your email and a password to continue.");
      return;
    }
    if (password.length < 6) {
      setError("Passwords need at least 6 characters.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const result =
        mode === "signup"
          ? await supabase.auth.signUp({ email: email.trim(), password })
          : await supabase.auth.signInWithPassword({ email: email.trim(), password });

      if (result.error) {
        setError(friendly(result.error.message));
      } else if (mode === "signup" && !result.data.session) {
        setNotice("Account created. Confirm your email address, then log in.");
        setMode("login");
      }
    } catch (caught) {
      setError(friendly(caught instanceof Error ? caught.message : ""));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={authOpen} onOpenChange={setAuthOpen}>
      <DialogContent label={mode === "login" ? "Log in" : "Create an account"}>
        <div className="rounded-t-2xl px-7 pb-2 pt-7">
          <h2 className="text-xl font-medium">{mode === "login" ? "Log in" : "Create an account"}</h2>
          <p className="mt-2 text-base text-fg-2">
            {gateMessage ||
              "An account keeps your resume, tracker and coaching tied to you. Searching stays open to everyone."}
          </p>
        </div>

        <div className="px-7 pb-7 pt-4">
          {!isSupabaseConfigured ? (
            <div className="rounded-lg border border-line/14 bg-surface-2 p-4 text-sm leading-relaxed text-fg-2">
              Supabase is not configured, so the app runs in open mode — every feature works without
              an account. To enable logins, add{" "}
              <code className="font-mono text-xs">VITE_SUPABASE_URL</code> and{" "}
              <code className="font-mono text-xs">VITE_SUPABASE_ANON_KEY</code> to{" "}
              <code className="font-mono text-xs">frontend/.env</code>.
            </div>
          ) : (
            <>
              <form
                className="space-y-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submit();
                }}
              >
                <label className="block">
                  <span className="label">Email</span>
                  <span className="relative block">
                    <Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" />
                    <input
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="field pl-9"
                      placeholder="you@email.com"
                    />
                  </span>
                  <span className="mt-1.5 block text-sm text-fg-3">
                    Any address works. Use the one you apply from, not your university email
                  </span>
                </label>

                <label className="block">
                  <span className="label">Password</span>
                  <span className="relative block">
                    <Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" />
                    <input
                      type="password"
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="field pl-9"
                      placeholder="At least 6 characters"
                    />
                  </span>
                </label>

                {error && <p className="text-sm leading-5 text-negative">{error}</p>}
                {notice && <p className="text-sm leading-5 text-positive">{notice}</p>}

                <Button type="submit" variant="primary" loading={busy} className="w-full">
                  {mode === "login" ? "Log in" : "Create account"}
                </Button>
              </form>

              <p className="mt-5 text-center text-sm text-fg-2">
                {mode === "login" ? "No account yet?" : "Already registered?"}{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === "login" ? "signup" : "login");
                    setError("");
                    setNotice("");
                  }}
                  className="font-medium text-accent underline-offset-4 hover:underline"
                >
                  {mode === "login" ? "Create one" : "Log in instead"}
                </button>
              </p>
            </>
          )}

          <button
            type="button"
            onClick={() => setAuthOpen(false)}
            className="mt-4 w-full text-center text-xs text-fg-3 transition hover:text-fg-2"
          >
            Continue without an account
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
