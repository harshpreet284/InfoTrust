import { useState } from 'react';
import { useAuth } from './AuthProvider';
import { Button } from '../ui/Button';

export function LogoutButton() {
  const { logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = () => {
    setIsLoggingOut(true);
    logout();
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleLogout}
      isLoading={isLoggingOut}
      loadingText="Signing out..."
    >
      Sign out
    </Button>
  );
}
