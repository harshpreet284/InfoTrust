import { Link } from 'react-router-dom';
import { ROUTES } from '../../lib/routes';

export function NotFoundPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8 text-center">
      <h1 className="text-2xl font-bold text-foreground">Page Not Found</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        The page you requested does not exist.
      </p>
      <Link
        to={ROUTES.HOME}
        className="mt-6 text-sm font-medium text-secondary hover:underline"
      >
        Return to home
      </Link>
    </main>
  );
}
