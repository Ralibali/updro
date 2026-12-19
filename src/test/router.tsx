/**
 * Test stand-ins for React Router's MemoryRouter, Routes and Route, built on TanStack Router so
 * that components using "@/lib/router-compat" get a real router in tests.
 * Route params use React Router syntax (":id", "*"); they are translated here.
 */
import { isValidElement, useState, type ReactElement, type ReactNode } from "react";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
  type AnyRoute,
} from "@tanstack/react-router";

import { parseSearch, stringifySearch } from "@/lib/searchParams";

export * from "@/lib/router-compat";

type Entry = string | { pathname: string; search?: string; hash?: string; state?: unknown };
export interface MemoryRouterProps {
  children?: ReactNode;
  initialEntries?: Entry[] | undefined;
  initialIndex?: number | undefined;
}
interface RouteProps {
  path?: string;
  index?: boolean;
  element?: ReactNode;
  children?: ReactNode;
}

/** Declares a route inside <Routes>. Rendered by MemoryRouter, never directly. */
export function Route(_props: RouteProps): null {
  return null;
}

/** Marks where the matched route renders. */
export function Routes(_props: { children?: ReactNode }) {
  return <Outlet />;
}

const childrenOf = (node: ReactNode): ReactNode[] => (Array.isArray(node) ? node.flatMap(childrenOf) : [node]);

function findRoutes(node: ReactNode): ReactElement<{ children?: ReactNode }> | null {
  for (const child of childrenOf(node)) {
    if (!isValidElement<{ children?: ReactNode }>(child)) continue;
    if (child.type === Routes) return child;
    const nested = findRoutes(child.props.children);
    if (nested) return nested;
  }
  return null;
}

const toTanStackPath = (path: string) =>
  path
    .replace(/^\/+/, "")
    .replace(/\/?\*$/, "/$")
    .replace(/:(\w+)/g, "$$$1")
    .replace(/^\/+/, "");

function buildRoutes(node: ReactNode, parent: AnyRoute): AnyRoute[] {
  const routes: AnyRoute[] = [];
  for (const child of childrenOf(node)) {
    if (!isValidElement<RouteProps>(child)) continue;
    if (child.type !== Route) {
      routes.push(...buildRoutes(child.props.children, parent));
      continue;
    }
    const { path, index, element, children } = child.props;
    const route: AnyRoute = createRoute({
      getParentRoute: () => parent,
      path: index ? "/" : toTanStackPath(path ?? "") || "/",
      component: () => <>{element ?? <Outlet />}</>,
    });
    const nested = buildRoutes(children, route);
    routes.push(nested.length ? route.addChildren(nested) : route);
  }
  return routes;
}

const entryPath = (entry: Entry) =>
  typeof entry === "string" ? entry : entry.pathname + (entry.search ?? "") + (entry.hash ?? "");

export function MemoryRouter({ children, initialEntries = ["/"], initialIndex }: MemoryRouterProps) {
  const [router] = useState(() => {
    const declared = findRoutes(children);
    const rootRoute = createRootRoute({ component: () => <>{children}</>, notFoundComponent: () => null });
    const routes = declared ? buildRoutes(declared.props.children, rootRoute) : [];
    if (!declared) routes.push(createRoute({ getParentRoute: () => rootRoute, path: "$", component: () => null }));
    const history = createMemoryHistory({
      initialEntries: initialEntries.map(entryPath),
      ...(initialIndex !== undefined ? { initialIndex } : {}),
    });
    const current = initialEntries[initialIndex ?? initialEntries.length - 1];
    if (current && typeof current !== "string" && current.state !== undefined) {
      history.replace(entryPath(current), current.state as never);
    }
    const created = createRouter({ routeTree: rootRoute.addChildren(routes), history, parseSearch, stringifySearch });
    // React Router rendered the matched route in the first render. TanStack Router matches in an
    // effect, so settle the first match here; tests then keep their synchronous queries.
    const matches = created.matchRoutes(created.latestLocation).map((match) => ({ ...match, status: "success" as const }));
    created.stores.setMatches(matches);
    created.stores.resolvedLocation.set(created.latestLocation);
    created.stores.status.set("idle");
    return created;
  });
  return <RouterProvider router={router} />;
}
