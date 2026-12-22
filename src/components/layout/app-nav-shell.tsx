import { getIsAdmin } from "@/lib/auth";
import { Sidebar } from "./sidebar";
import { MobileHeader } from "./mobile-header";

/**
 * Isolated async auth slots wrapped in <Suspense> by RootLayout so reading
 * cookies() for admin nav items never forces public routes out of ISR.
 */
export async function SidebarSlot() {
  const isAdmin = await getIsAdmin();
  return <Sidebar isAdmin={isAdmin} />;
}

export async function MobileHeaderSlot() {
  const isAdmin = await getIsAdmin();
  return <MobileHeader isAdmin={isAdmin} />;
}
