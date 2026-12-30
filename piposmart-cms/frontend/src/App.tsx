import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import CmsShell from "@/components/CmsShell";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { hasPermission, type AdminPermissionKey } from "@/lib/permissions";
import ClientsPage from "@/pages/ClientsPage";
import CommentsPage from "@/pages/CommentsPage";
import DashboardPage from "@/pages/DashboardPage";
import DevicesPage from "@/pages/DevicesPage";
import InquiriesPage from "@/pages/InquiriesPage";
import LoginPage from "@/pages/LoginPage";
import MediaPage from "@/pages/MediaPage";
import PartnersPage from "@/pages/PartnersPage";
import PlansPage from "@/pages/PlansPage";
import PostEditorPage from "@/pages/PostEditorPage";
import PostsPage from "@/pages/PostsPage";
import SettingsPage from "@/pages/SettingsPage";
import UsersPage from "@/pages/UsersPage";

function RequireAuthRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8f9fb] text-sm text-gray-500">
        Memuat sesi CMS...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RequirePermission({ perm, children }: { perm: AdminPermissionKey; children: ReactNode }) {
  const { user } = useAuth();
  if (!hasPermission(user, perm)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function RequireMaster({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (user?.role !== "master") return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            element={
              <RequireAuthRoute>
                <CmsShell />
              </RequireAuthRoute>
            }
          >
            <Route index element={<DashboardPage />} />

            <Route path="artikel" element={<RequirePermission perm="artikel"><PostsPage kind="article" /></RequirePermission>} />
            <Route path="artikel/baru" element={<RequirePermission perm="artikel"><PostEditorPage kind="article" /></RequirePermission>} />
            <Route path="artikel/:id" element={<RequirePermission perm="artikel"><PostEditorPage kind="article" /></RequirePermission>} />

            <Route path="promo" element={<RequirePermission perm="promo"><PostsPage kind="promo" /></RequirePermission>} />
            <Route path="promo/baru" element={<RequirePermission perm="promo"><PostEditorPage kind="promo" /></RequirePermission>} />
            <Route path="promo/:id" element={<RequirePermission perm="promo"><PostEditorPage kind="promo" /></RequirePermission>} />

            <Route path="mitra" element={<RequirePermission perm="mitra"><PartnersPage /></RequirePermission>} />
            <Route path="paket" element={<RequirePermission perm="paket"><PlansPage /></RequirePermission>} />
            <Route path="klien" element={<RequirePermission perm="pelanggan"><ClientsPage /></RequirePermission>} />
            <Route path="pelanggan" element={<Navigate to="/klien" replace />} />
            <Route path="perangkat" element={<RequirePermission perm="perangkat"><DevicesPage /></RequirePermission>} />
            <Route path="media" element={<RequirePermission perm="media"><MediaPage /></RequirePermission>} />
            <Route path="komentar" element={<RequirePermission perm="komentar"><CommentsPage /></RequirePermission>} />
            <Route path="pesan" element={<RequirePermission perm="pesan"><InquiriesPage /></RequirePermission>} />

            <Route path="pengaturan" element={<SettingsPage />} />
            <Route path="akun" element={<RequireMaster><UsersPage /></RequireMaster>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
