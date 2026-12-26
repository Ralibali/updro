/**
 * Router-compat shim — bridges React Router v6 call sites to
 * @tanstack/react-router without hand-rewriting every component.
 */
import {
  useNavigate as tsNavigate,
  useLocation as tsLocation,
  useMatch,
  useParams as tsParams,
  useSearch as tsSearch,
  useRouter,
  useLinkProps,
  Link as TSLink,
  Outlet as TSOutlet,
} from "@tanstack/react-router";
import {
  useMemo,
  useCallback,
  useLayoutEffect,
  useRef,
  forwardRef,
  type ComponentProps,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";

// ---------- shared URL parsing ----------

function parseTo(to: string): { pathname: string; search?: Record<string, string>; hash?: string } {
  const [beforeHash = "", hashStr] = (to ?? "").split("#");
  const [pathname, searchStr] = beforeHash.split("?");
  return {
    // react-router keeps the current path for search-only ("?a=1") and
    // hash-only ("#section") targets; TanStack's "." means current route.
    pathname: pathname || ".",
    ...(searchStr ? { search: Object.fromEntries(new URLSearchParams(searchStr)) } : {}),
    ...(hashStr ? { hash: hashStr } : {}),
  };
}

// ---------- useNavigate ----------

export type NavigateOptions = { replace?: boolean; state?: unknown };

export type NavigateFunction = {
  (to: string | number, options?: NavigateOptions): void;
  (delta: number): void;
};

export function useNavigate(): NavigateFunction {
  const tsNav = tsNavigate();
  const router = useRouter();
  return useCallback((to: string | number, options?: NavigateOptions) => {
    if (typeof to === "number") {
      router.history.go(to);
      return;
    }
    const { pathname, search, hash } = parseTo(to);
    tsNav({
      to: pathname,
      ...(search ? { search: search as never } : {}),
      ...(hash ? { hash } : {}),
      ...(options?.state !== undefined ? { state: options.state as never } : {}),
      ...(options?.replace !== undefined ? { replace: options.replace } : {}),
    });
  }, [tsNav, router]) as NavigateFunction;
}

// ---------- useLocation ----------

// Local changes to the stock shim, both to match react-router:
// - searchStr may or may not carry its leading "?"; emit exactly one.
// - TanStack keeps its own bookkeeping keys in history state; callers get only what the app
//   stored, or null when it stored nothing.
function appState(state: unknown): unknown {
  if (!state || typeof state !== "object") return null;
  const entries = Object.entries(state).filter(([key]) => key !== "key" && !key.startsWith("__"));
  return entries.length ? Object.fromEntries(entries) : null;
}

export function useLocation() {
  const loc = tsLocation();
  const query = (loc.searchStr ?? "").replace(/^\?+/, "");
  return useMemo(
    () => ({
      pathname: loc.pathname,
      search: query ? `?${query}` : "",
      hash: loc.hash ? `#${loc.hash.replace(/^#/, "")}` : "",
      state: appState(loc.state),
      // New for every navigation, as in react-router, so a page can reload on a repeated visit.
      key: (loc.state as { __TSR_key?: string } | undefined)?.__TSR_key ?? loc.pathname + query,
    }),
    [loc.pathname, query, loc.hash, loc.state],
  );
}

// The URL can already point at the next page while this route is still on screen.
export function useMatchedPathname() {
  return useMatch({ strict: false, select: match => match.pathname });
}

// ---------- useParams ----------

export function useParams<T extends Record<string, string | undefined> = Record<string, string | undefined>>(): T {
  return tsParams({ strict: false } as never) as T;
}


// ---------- useSearchParams ----------

export function useSearchParams(): [URLSearchParams, (init: URLSearchParams | Record<string, string> | ((prev: URLSearchParams) => URLSearchParams), opts?: { replace?: boolean }) => void] {
  const loc = tsLocation();
  const nav = tsNavigate();
  const router = useRouter();
  const params = useMemo(() => new URLSearchParams(loc.searchStr ?? ""), [loc.searchStr]);
  const setParams = useCallback(
    (
      init: URLSearchParams | Record<string, string> | ((prev: URLSearchParams) => URLSearchParams),
      opts?: { replace?: boolean },
    ) => {
      // Functional updaters read the router's live location, not the render
      // snapshot — react-router passes call-time params, and chained updates
      // within one tick must see each other's writes.
      const live = router.state.location;
      const current = new URLSearchParams(live.searchStr ?? "");
      const next =
        typeof init === "function"
          ? init(current)
          : init instanceof URLSearchParams
            ? init
            : new URLSearchParams(init);
      const searchObj: Record<string, string> = {};
      next.forEach((v, k) => { searchObj[k] = v; });
      nav({
        to: live.pathname,
        search: searchObj as never,
        ...(opts?.replace !== undefined ? { replace: opts.replace } : {}),
      });
    },
    [nav, router],
  );
  return [params, setParams];
}

// ---------- Link ----------

export type LinkProps = Omit<ComponentProps<typeof TSLink>, "to"> & {
  to: string;
  replace?: boolean;
  state?: unknown;
  children?: ReactNode;
};

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { to, replace, state, children, "aria-current": ariaCurrent, ...rest },
  ref,
) {
  const { pathname, search, hash } = parseTo(to);
  const router = useRouter();
  // TanStack marks the active link with a class, aria-current and data-status; react-router's Link adds none.
  const {
    "aria-current": _ariaCurrent,
    "data-status": _dataStatus,
    ...anchorProps
  } = useLinkProps(
    {
      to: pathname,
      activeProps: {},
      ...(search ? { search } : {}),
      ...(hash ? { hash } : {}),
      ...(replace !== undefined ? { replace } : {}),
      ...(state !== undefined ? { state } : {}),
      ...rest,
    } as never,
    ref as never,
  ) as ComponentProps<"a"> & { "data-status"?: string };
  // react-router counts a click on a link to the open page as a visit, and pages reload their data
  // on it. TanStack skips an unchanged address and state, so replace the entry with a marked state.
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (anchorProps.href !== router.latestLocation.href) return anchorProps.onClick?.(event);
    rest.onClick?.(event as never);
    if (event.defaultPrevented || event.button !== 0 || rest.target === "_blank") return;
    if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    router.history.replace(router.latestLocation.href, { ...(state as object | undefined), __visit: event.timeStamp });
  };
  return (
    <a
      {...anchorProps}
      onClick={onClick}
      {...(ariaCurrent !== undefined ? { "aria-current": ariaCurrent } : {})}
    >
      {children as ReactNode}
    </a>
  );
});

// ---------- Navigate ----------

export function Navigate({ to, replace, state }: { to: string; replace?: boolean | undefined; state?: unknown }) {
  // Local change to the stock shim. TanStack reports the pending location to useLocation before
  // the old route unmounts, so a guard that builds `to` from the location would see its own
  // target and navigate again (losing e.g. ?next=). react-router switches both at once, so the
  // first target is the intended one: navigate once per mount.
  const navigate = useNavigate();
  const started = useRef(false);
  useLayoutEffect(() => {
    if (started.current) return;
    started.current = true;
    navigate(to, {
      ...(replace !== undefined ? { replace } : {}),
      ...(state !== undefined ? { state } : {}),
    });
  }, [navigate, to, replace, state]);
  return null;
}

// ---------- Outlet ----------

export const Outlet = TSOutlet;

// ---------- NavLink ----------

type NavLinkRenderProps = { isActive: boolean; isPending: boolean };

export type NavLinkProps = Omit<LinkProps, "className" | "style" | "children"> & {
  end?: boolean;
  caseSensitive?: boolean;
  className?: string | ((props: NavLinkRenderProps) => string | undefined);
  style?: CSSProperties | ((props: NavLinkRenderProps) => CSSProperties | undefined);
  children?: ReactNode | ((props: NavLinkRenderProps) => ReactNode);
};

export const NavLink = forwardRef<HTMLAnchorElement, NavLinkProps>(function NavLink(
  { to, end = false, caseSensitive = false, className, style, children, "aria-current": ariaCurrent = "page", ...rest },
  ref,
) {
  const router = useRouter();
  const loc = tsLocation();
  let current = loc.pathname;
  let target = router.buildLocation({ to: parseTo(to).pathname as never }).pathname;
  if (!caseSensitive) {
    current = current.toLowerCase();
    target = target.toLowerCase();
  }
  const endSlash = target !== "/" && target.endsWith("/") ? target.length - 1 : target.length;
  const isActive =
    current === target || (!end && current.startsWith(target) && current.charAt(endSlash) === "/");
  // isPending is always false: react-router sets it only under a data router.
  const renderProps: NavLinkRenderProps = { isActive, isPending: false };
  const resolvedClassName =
    typeof className === "function"
      ? className(renderProps)
      : [className, isActive ? "active" : null].filter(Boolean).join(" ") || undefined;
  const resolvedStyle = typeof style === "function" ? style(renderProps) : style;
  return (
    <Link
      ref={ref}
      to={to}
      {...(resolvedClassName ? { className: resolvedClassName } : {})}
      {...(resolvedStyle ? { style: resolvedStyle } : {})}
      {...(isActive ? { "aria-current": ariaCurrent } : {})}
      {...(rest as Record<string, unknown>)}
    >
      {typeof children === "function" ? children(renderProps) : children}
    </Link>
  );
});
