import express from "express";
import { beforeEach, describe, expect, test, jest } from "@jest/globals";

import { createServer, requestJson } from "./helpers/http.js";

const createRouterMockModule = (label) => {
  const router = express.Router();
  const handler = jest.fn((_req, res) =>
    res.status(200).json({ route: label, ok: true }),
  );

  router.get("/ping", handler);

  return { router, handler };
};

const loadRootRouter = async () => {
  const auth = createRouterMockModule("auth");
  const twoFactor = createRouterMockModule("2fa");
  const user = createRouterMockModule("user");
  const google = createRouterMockModule("google");

  await jest.unstable_mockModule(
    "../../.jest-dist/src/routes/auth/auth.route.js",
    () => ({
      authRouter: auth.router,
    }),
  );

  await jest.unstable_mockModule(
    "../../.jest-dist/src/routes/2FA/2fa.route.js",
    () => ({
      twoFactorAuthRouter: twoFactor.router,
    }),
  );

  await jest.unstable_mockModule(
    "../../.jest-dist/src/routes/user/user.route.js",
    () => ({
      userRouter: user.router,
    }),
  );

  await jest.unstable_mockModule(
    "../../.jest-dist/src/routes/googleOauth/oauth.routre.js",
    () => ({
      googleOauthRouter: google.router,
    }),
  );

  const { router } = await import("../../.jest-dist/src/routes/index.js");

  return {
    router,
    handlers: {
      auth: auth.handler,
      twoFactor: twoFactor.handler,
      user: user.handler,
      google: google.handler,
    },
  };
};

beforeEach(() => {
  jest.resetModules();
});

describe("root router", () => {
  test.each([
    ["/api/v1/auth/ping", "auth"],
    ["/api/v1/2fa/ping", "twoFactor"],
    ["/api/v1/user/ping", "user"],
    ["/api/v1/auth/google/ping", "google"],
  ])("mounts %s correctly", async (path, handlerName) => {
    const { router, handlers } = await loadRootRouter();
    const server = await createServer((app) => {
      app.use("/api/v1", router);
    });

    try {
      const result = await requestJson(server, path);

      expect(result.status).toBe(200);
      expect(result.body).toEqual({
        route:
          handlerName === "twoFactor"
            ? "2fa"
            : handlerName === "google"
              ? "google"
              : handlerName,
        ok: true,
      });
      expect(handlers[handlerName]).toHaveBeenCalledTimes(1);
    } finally {
      await server.close();
    }
  });
});
