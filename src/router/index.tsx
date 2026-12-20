import { createBrowserRouter, redirect } from "react-router-dom";
import { Layout } from "@/shared/components/Layout";
import LandingPage from "@/features/landing/pages/LandingPage";
import LoginPage from "@/features/auth/pages/LoginPage";
import SignupPage from "@/features/auth/pages/SignupPage";
import ForgotPasswordPage from "@/features/auth/pages/ForgotPasswordPage";
import ResetPasswordPage from "@/features/auth/pages/ResetPasswordPage";
import AcceptInvitePage from "@/features/auth/pages/AcceptInvitePage";
import ActivityPage from "@/features/activity/pages/ActivityPage";
import DashboardPage from "@/features/dashboard/pages/DashboardPage";
import InvoicesPage from "@/features/invoices/pages/InvoicesPage";
import InvoiceDetailPage from "@/features/invoices/pages/InvoiceDetailPage";
import VendorsPage from "@/features/vendors/pages/VendorsPage";
import SettingsPage from "@/features/settings/pages/SettingsPage";
import { authApi } from "@/services/auth.api";
import { apiClient } from "@/services/api-client";

async function requireAuth() {
  if (!apiClient.getToken()) {
    return redirect("/login");
  }

  try {
    const session = await authApi.getSession();
    if (!session.authenticated) {
      return redirect("/login");
    }
    return null;
  } catch {
    return redirect("/login");
  }
}

async function requireGuest() {
  if (!apiClient.getToken()) {
    return null;
  }

  try {
    const session = await authApi.getSession();
    if (session.authenticated) {
      return redirect("/dashboard");
    }
    return null;
  } catch {
    return null;
  }
}

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage />,
    loader: requireGuest,
  },
  {
    path: "/signup",
    element: <SignupPage />,
    loader: requireGuest,
  },
  {
    path: "/forgot-password",
    element: <ForgotPasswordPage />,
    loader: requireGuest,
  },
  {
    // No guard: the link works whether or not someone is signed in on this browser
    path: "/reset-password",
    element: <ResetPasswordPage />,
  },
  {
    // No guard: signed-out visitors are asked to sign in, then the invite is accepted
    path: "/accept-invite",
    element: <AcceptInvitePage />,
  },
  {
    // Public; signed-in visitors go straight to the dashboard
    path: "/",
    element: <LandingPage />,
    loader: requireGuest,
  },
  {
    element: <Layout />,
    loader: requireAuth,
    children: [
      {
        path: "dashboard",
        element: <DashboardPage />,
      },
      {
        path: "invoices",
        element: <InvoicesPage />,
      },
      {
        path: "invoices/:id",
        element: <InvoiceDetailPage />,
      },
      {
        path: "vendors",
        element: <VendorsPage />,
      },
      {
        path: "activity",
        element: <ActivityPage />,
      },
      {
        path: "settings",
        element: <SettingsPage />,
      },
    ],
  },
]);
