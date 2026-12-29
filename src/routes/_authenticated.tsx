import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { carregarConta } from "@/lib/conta";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const conta = await carregarConta();
    if (!conta) throw redirect({ to: "/auth" });
    return { conta };
  },
  component: () => <Outlet />,
});
