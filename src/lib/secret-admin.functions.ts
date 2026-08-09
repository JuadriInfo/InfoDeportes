import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Acceso al panel oculto: la clave se comprueba SIEMPRE en el servidor.
export const secretAdminData = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ pass: z.string().max(40) }).parse(data))
  .handler(async ({ data }) => {
    const { checkPass, loadSecretAdminData } = await import("./secret-admin.server");
    if (!checkPass(data.pass)) return { ok: false as const };
    const payload = await loadSecretAdminData();
    return { ok: true as const, ...payload };
  });

export const secretAdminRecheck = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        pass: z.string().max(40),
        kind: z.enum(["news", "podcast"]),
        id: z.string().max(120),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { checkPass, recheckOne } = await import("./secret-admin.server");
    if (!checkPass(data.pass)) return { ok: false as const, error: "No autorizado" };
    return recheckOne(data.kind, data.id);
  });

// Reparación automática de todas las fuentes en rojo.
export const secretAdminRepairAll = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ pass: z.string().max(40) }).parse(data))
  .handler(async ({ data }) => {
    const { checkPass, repairAllFailing } = await import("./secret-admin.server");
    if (!checkPass(data.pass)) return { ok: false as const, results: [] };
    const results = await repairAllFailing();
    return { ok: true as const, results };
  });
