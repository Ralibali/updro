/**
 * Test stand-ins for React Router's MemoryRouter, Routes and Route, built on TanStack Router so
 * that components using "@/lib/router-compat" get a real router in tests.
 * Route params use React Router syntax (":id", "*"); they are translated here.
 */
import { createContext, isValidElement, useContext, useState, type ReactElement, type ReactNode } from "react";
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

type Entry = string | { pathname: string; search?: string; hash?: string; key?: string; state?: unknown };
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

/** Every <Route> in the tree, in the order buildRoutes visits them. */
function routeList(node: ReactNode): ReactElement<RouteProps>[] {
  return childrenOf(node).flatMap((child) => {
    if (!isValidElement<RouteProps>(child)) return [];
    const nested = routeList(child.props.children);
    return child.type === Route ? [child, ...nested] : nested;
  });
}

// The router is created once. Pages read the current tree, so `rerender` can replace them.
const Tree = createContext<ReactNode>(null);
const CurrentTree = () => <>{useContext(Tree)}</>;
function CurrentElement({ position }: { position: number }) {
  return <>{routeList(findRoutes(useContext(Tree))?.props.children)[position]?.props.element ?? <Outlet />}</>;
}

function buildRoutes(node: ReactNode, parent: AnyRoute, count = { next: 0 }): AnyRoute[] {
  const routes: AnyRoute[] = [];
  for (const child of childrenOf(node)) {
    if (!isValidElement<RouteProps>(child)) continue;
    if (child.type !== Route) {
      routes.push(...buildRoutes(child.props.children, parent, count));
      continue;
    }
    const { path, index, children } = child.props;
    const position = count.next++;
    const route: AnyRoute = createRoute({
      getParentRoute: () => parent,
      path: index ? "/" : toTanStackPath(path ?? "") || "/",
      component: () => <CurrentElement position={position} />,
    });
    const nested = buildRoutes(children, route, count);
    routes.push(nested.length ? route.addChildren(nested) : route);
  }
  return routes;
}

const entryPath = (entry: Entry) =>
  typeof entry === "string" ? entry : entry.pathname + (entry.search ?? "") + (entry.hash ?? "");

export function MemoryRouter({ children, initialEntries = ["/"], initialIndex }: MemoryRouterProps) {
  const [router] = useState(() => {
    const declared = findRoutes(children);
    const rootRoute = createRootRoute({ component: CurrentTree, notFoundComponent: () => null });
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
    // A reload keeps the entry's key, so a test can open the same entry twice.
    if (current && typeof current !== "string" && current.key) {
      Object.assign(history.location.state, { key: current.key, __TSR_key: current.key });
    }
    const created = createRouter({ routeTree: rootRoute.addChildren(routes), history, parseSearch, stringifySearch });
    // React Router rendered the matched route in the same render as the navigation. TanStack Router
    // matches in an effect, so settle the first match and every later one here; tests then keep
    // their synchronous queries.
    const settle = () => {
      const matches = created.matchRoutes(created.latestLocation).map((match) => ({ ...match, status: "success" as const }));
      created.stores.setMatches(matches);
      created.stores.resolvedLocation.set(created.latestLocation);
      created.stores.status.set("idle");
    };
    settle();
    history.subscribe(() => {
      created.updateLatestLocation();
      settle();
    });
    return created;
  });
  return (
    <Tree.Provider value={children}>
      <RouterProvider router={router} />
    </Tree.Provider>
  );
}
