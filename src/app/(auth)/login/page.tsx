import { Suspense } from 'react';
import { LoginForm } from './LoginForm';

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="h-48 animate-pulse rounded-md bg-gray-100" />
      }
    >
      <LoginForm />
    </Suspense>
  );
}
