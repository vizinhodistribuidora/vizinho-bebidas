import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { CartProvider } from "@/components/app/cart-context";
import { SideNav } from "@/components/app/side-nav";
import { CartBar } from "@/components/app/cart-bar";
import { CartModal } from "@/components/app/cart-modal";
import { FlyToBagProvider } from "@/components/app/fly-to-bag";
import { CustomerProvider } from "@/components/app/customer-context";
import { FavoritesProvider } from "@/components/app/favorites-context";
import { Toaster } from "@/components/ui/sonner";
import { reportAppError } from "../lib/error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">The page you're looking for doesn't exist or has been moved.</p>
        <div className="mt-6"><Link to="/" className="inline-flex items-center justify-center rounded-[8px] bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90">Go home</Link></div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => { reportAppError(error, { boundary: "tanstack_root_error_component" }); }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4"><div className="max-w-md text-center">
      <h1 className="text-xl font-semibold tracking-tight text-foreground">This page didn't load</h1>
      <p className="mt-2 text-sm text-muted-foreground">Something went wrong on our end. You can try refreshing or head back home.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2"><button onClick={() => { router.invalidate(); reset(); }} className="inline-flex items-center justify-center rounded-[8px] bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90">Try again</button><a href="/" className="inline-flex items-center justify-center rounded-[8px] border border-input bg-background px-4 py-2 text-sm font-bold text-foreground transition-colors hover:bg-accent">Go home</a></div>
    </div></div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" }, { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Vizinho Distribuidora — Delivery de bebidas" },
      { name: "description", content: "Cerveja gelada, energéticos, destilados e conveniência na sua porta." },
      { property: "og:title", content: "Vizinho Distribuidora — Delivery de bebidas" },
      { property: "og:description", content: "Cerveja gelada, energéticos, destilados e conveniência na sua porta." },
      { property: "og:type", content: "website" }, { property: "og:image", content: "/vizinho-logo.jpg" },
      { name: "twitter:card", content: "summary_large_image" }, { name: "theme-color", content: "#F6F5F2" },
    ],
    links: [
      { rel: "stylesheet", href: appCss }, { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" }, { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "icon", href: "/icon-512.svg", type: "image/svg+xml", sizes: "512x512" }, { rel: "icon", href: "/icon-1024.svg", type: "image/svg+xml", sizes: "1024x1024" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return <html lang="pt-BR"><head><HeadContent /></head><body>{children}<Scripts /></body></html>;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isAdmin = pathname.startsWith("/admin");
  const isComboBuilder = pathname === "/montar-combo";
  return <QueryClientProvider client={queryClient}><CustomerProvider><FavoritesProvider><CartProvider><FlyToBagProvider><SideNav /><Outlet />{!isAdmin && pathname !== "/checkout" && !isComboBuilder && <CartBar />}{!isAdmin && <CartModal />}<Toaster /></FlyToBagProvider></CartProvider></FavoritesProvider></CustomerProvider></QueryClientProvider>;
}
