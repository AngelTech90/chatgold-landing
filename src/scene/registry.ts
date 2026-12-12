import { appScene } from "./scenes/app";
import { backupScene } from "./scenes/backup";
import { businessScene } from "./scenes/business";
import { catalogScene } from "./scenes/catalog";
import { chatScene } from "./scenes/chat";
import { closingScene } from "./scenes/closing";
import { communityScene } from "./scenes/community";
import { deliveryScene } from "./scenes/delivery";
import { emailScene } from "./scenes/email";
import { emodScene } from "./scenes/emod";
import { heroScene } from "./scenes/hero";
import { measureScene } from "./scenes/measure";
import { methodsScene } from "./scenes/methods";
import { metricsScene } from "./scenes/metrics";
import { paidScene } from "./scenes/paid";
import { plansScene } from "./scenes/plans";
import { publishScene } from "./scenes/publish";
import { stockScene } from "./scenes/stock";
import { studioScene } from "./scenes/studio";
import { verdictScene } from "./scenes/verdict";
import type { SceneFactory } from "./types";
import type { ViewName } from "./views";

/** `data-scene` name → factory. Adding a scene is one line here plus its name in views.ts. */
export const REGISTRY: Record<ViewName, SceneFactory> = {
  main: heroScene,
  metrics: metricsScene,
  chat: chatScene,
  community: communityScene,
  stock: stockScene,
  catalog: catalogScene,
  paid: paidScene,
  verdict: verdictScene,
  methods: methodsScene,
  delivery: deliveryScene,
  "meta-ads": measureScene,
  studio: studioScene,
  publish: publishScene,
  email: emailScene,
  app: appScene,
  backup: backupScene,
  business: businessScene,
  emod: emodScene,
  plans: plansScene,
  closing: closingScene,
};
