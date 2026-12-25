import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthGate } from './AuthGate';
import { AppShell } from './AppShell';
import { LoginPage } from '@/features/auth/LoginPage';
import { CalendarPage } from '@/features/calendar/CalendarPage';
import { BookingsPage } from '@/features/bookings/BookingsPage';
import { PaymentsPage } from '@/features/payments/PaymentsPage';
import { ClientsPage } from '@/features/clients/ClientsPage';
import { HallsPage } from '@/features/halls/HallsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { ExpensesPage } from '@/features/expenses/ExpensesPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/dashboard"
          element={
            <AuthGate>
              <AppShell>
                <DashboardPage />
              </AppShell>
            </AuthGate>
          }
        />
        <Route
          path="/calendar"
          element={
            <AuthGate>
              <AppShell>
                <CalendarPage />
              </AppShell>
            </AuthGate>
          }
        />
        <Route
          path="/bookings"
          element={
            <AuthGate>
              <AppShell>
                <BookingsPage />
              </AppShell>
            </AuthGate>
          }
        />
        <Route
          path="/clients"
          element={
            <AuthGate>
              <AppShell>
                <ClientsPage />
              </AppShell>
            </AuthGate>
          }
        />
        <Route
          path="/payments"
          element={
            <AuthGate>
              <AppShell>
                <PaymentsPage />
              </AppShell>
            </AuthGate>
          }
        />
        <Route
          path="/expenses"
          element={
            <AuthGate>
              <AppShell>
                <ExpensesPage />
              </AppShell>
            </AuthGate>
          }
        />
        <Route
          path="/halls"
          element={
            <AuthGate>
              <AppShell>
                <HallsPage />
              </AppShell>
            </AuthGate>
          }
        />
        <Route
          path="/settings"
          element={
            <AuthGate allowedRoles={['admin']}>
              <AppShell>
                <SettingsPage />
              </AppShell>
            </AuthGate>
          }
        />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
