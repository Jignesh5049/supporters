import { Redirect } from 'expo-router';

/**
 * Resetting a password starts with a texted code, which the forgot-password flow handles end to
 * end (POST /v1/auth/password/reset). This path only exists so an old link still lands there.
 */
export default function ResetPasswordRoute() {
  return <Redirect href="/forgot-password" />;
}
