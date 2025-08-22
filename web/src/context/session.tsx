/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";

type SessionStatus = "loading" | "authenticated" | "unauthenticated";
type Session = { status: SessionStatus; user?: any };

const Ctx = createContext<Session>({ status: "loading" });

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>("loading");
  const [user, setUser] = useState<any>(undefined);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { credentials: "include" });
        if (!active) return;
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          setUser(data.user);
          setStatus("authenticated");
        } else {
          setStatus("unauthenticated");
        }
      } catch {
        setStatus("unauthenticated");
      }
    })();
    return () => { active = false; };
  }, []);

  return <Ctx.Provider value={{ status, user }}>{children}</Ctx.Provider>;
}

export function useSession() {
  return useContext(Ctx);
}
