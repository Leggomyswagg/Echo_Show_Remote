export type WebRoute = 'site' | 'app' | 'widget';

export function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

export function getWebRoute(pathname: string): WebRoute {
  const path = normalizePath(pathname);
  if (path === '/widget') return 'widget';
  if (path === '/app' || path.startsWith('/app/')) return 'app';
  if (path === '/' || path === '/index.html') return 'site';
  return 'app';
}

export function routePath(route: WebRoute): string {
  switch (route) {
    case 'site':
      return '/';
    case 'app':
      return '/app';
    case 'widget':
      return '/widget';
    default: {
      const exhaustive: never = route;
      return exhaustive;
    }
  }
}
