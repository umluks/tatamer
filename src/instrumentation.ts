export async function register() {
  // Executa apenas no runtime Node.js do servidor (não em edge nem no client)
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensureDefaultSuperAdmin } = await import("@/lib/ensureSuperAdmin");
    await ensureDefaultSuperAdmin();
  }
}
