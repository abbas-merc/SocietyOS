import { Redirect } from 'expo-router';
import { useAuthStore } from '@/store/authStore';

export default function Index() {
  const { isAuthenticated, user } = useAuthStore();

  // No session -> go to login
  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  // Session exists -> route based on role from the profiles table
  switch (user.role) {
    case 'admin':
      return <Redirect href="/(admin)/home" />;
    case 'committee':
      return <Redirect href="/(committee)/home" />;
    case 'support':
      return <Redirect href="/(support)/home" />;
    case 'resident':
    default:
      return <Redirect href="/(resident)/home" />;
  }
}
