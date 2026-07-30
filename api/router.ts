import { createRouter, publicQuery } from "./middleware";
import { guildRouter } from "./guildRouter";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  guild: guildRouter,
});

export type AppRouter = typeof appRouter;
