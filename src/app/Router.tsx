import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthGate } from './AuthGate';
import { AppShell } from './AppShell';
import { Skeleton } from '@/components/ui/Skeleton';

const LoginPage = lazy(() =>
  import('@/features/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const DashboardPage = lazy(() =>
  import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const CalendarPage = lazy(() =>
  import('@/features/calendar/CalendarPage').then((m) => ({ default: m.CalendarPage }))
);
const BookingsPage = lazy(() =>
  import('@/features/bookings/BookingsPage').then((m) => ({ default: m.BookingsPage }))
);
const ClientsPage = lazy(() =>
  import('@/features/clients/ClientsPage').then((m) => ({ default: m.ClientsPage }))
);
const PaymentsPage = lazy(() =>
  import('@/features/payments/PaymentsPage').then((m) => ({ default: m.PaymentsPage }))
);
const ExpensesPage = lazy(() =>
  import('@/features/expenses/ExpensesPage').then((m) => ({ default: m.ExpensesPage }))
);
const HallsPage = lazy(() =>
  import('@/features/halls/HallsPage').then((m) => ({ default: m.HallsPage }))
);
const SettingsPage = lazy(() =>
  import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

function RouteFallback() {
  return (
    <div className="p-lg space-y-md" aria-busy="true">
      <Skeleton className="h-8 w-56" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-md">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            <Suspense
              fallback={
                <div className="min-h-screen bg-canvas flex items-center justify-center">
                  <Skeleton className="h-96 w-full max-w-[28rem]" />
                </div>
              }
            >
              <LoginPage />
            </Suspense>
          }
        />
        <Route
          path="/dashboard"
          element={
            <AuthGate>
              <AppShell>
                <Suspense fallback={<RouteFallback />}>
                  <DashboardPage />
                </Suspense>
              </AppShell>
            </AuthGate>
          }
        />
        <Route
          path="/calendar"
          element={
            <AuthGate>
              <AppShell>
                <Suspense fallback={<RouteFallback />}>
                  <CalendarPage />
                </Suspense>
              </AppShell>
            </AuthGate>
          }
        />
        <Route
          path="/bookings"
          element={
            <AuthGate>
              <AppShell>
                <Suspense fallback={<RouteFallback />}>
                  <BookingsPage />
                </Suspense>
              </AppShell>
            </AuthGate>
          }
        />
        <Route
          path="/clients"
          element={
            <AuthGate>
              <AppShell>
                <Suspense fallback={<RouteFallback />}>
                  <ClientsPage />
                </Suspense>
              </AppShell>
            </AuthGate>
          }
        />
        <Route
          path="/payments"
          element={
            <AuthGate>
              <AppShell>
                <Suspense fallback={<RouteFallback />}>
                  <PaymentsPage />
                </Suspense>
              </AppShell>
            </AuthGate>
          }
        />
        <Route
          path="/expenses"
          element={
            <AuthGate>
              <AppShell>
                <Suspense fallback={<RouteFallback />}>
                  <ExpensesPage />
                </Suspense>
              </AppShell>
            </AuthGate>
          }
        />
        <Route
          path="/halls"
          element={
            <AuthGate>
              <AppShell>
                <Suspense fallback={<RouteFallback />}>
                  <HallsPage />
                </Suspense>
              </AppShell>
            </AuthGate>
          }
        />
        <Route
          path="/settings"
          element={
            <AuthGate allowedRoles={['admin']}>
              <AppShell>
                <Suspense fallback={<RouteFallback />}>
                  <SettingsPage />
                </Suspense>
              </AppShell>
            </AuthGate>
          }
        />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
