import { beforeEach, describe, expect, test, jest } from "@jest/globals";

import { createServer, requestJson } from "./helpers/http.js";

const createRateLimitServiceMock = () => ({
  getAuthRateLimit: () => (_req, _res, next) => next(),
  getGeneralRateLimit: () => (_req, _res, next) => next(),
});

const loadTwoFactorRouter = async () => {
  const generate2FASecret = jest.fn((_req, res) =>
    res.status(200).json({ route: "generate-secret", ok: true }),
  );
  const verify2FACode = jest.fn((_req, res) =>
    res.status(200).json({ route: "verify-code", ok: true }),
  );
  const protect = jest.fn((req, _res, next) => {
    req.user = {
      userId: "user-1",
      email: "ravi@example.com",
      role: "user",
      tokenVersion: 0,
    };
    next();
  });

  await jest.unstable_mockModule(
    "../../.jest-dist/src/services/rate-limit/rate-limit.js",
    () => ({
      RateLimitService: {
        getInstance: () => createRateLimitServiceMock(),
      },
    }),
  );

  await jest.unstable_mockModule(
    "../../.jest-dist/src/controller/2FA/2fa.controller.js",
    () => ({
      twoFactorAuthController: {
        generate2FASecret,
        verify2FACode,
      },
    }),
  );

  await jest.unstable_mockModule(
    "../../.jest-dist/src/middleware/auth.middleware.js",
    () => ({
      authMiddleware: {
        protect,
      },
    }),
  );

  const { twoFactorAuthRouter } = await import(
    "../../.jest-dist/src/routes/2FA/2fa.route.js"
  );

  return {
    twoFactorAuthRouter,
    generate2FASecret,
    verify2FACode,
    protect,
  };
};

beforeEach(() => {
  jest.resetModules();
});

describe("twoFactorAuthRouter", () => {
  test.each([
    ["POST", "/generate-secret", "generate2FASecret", "generate-secret"],
    ["POST", "/verify-code", "verify2FACode", "verify-code"],
  ])(
    "wires %s %s through authMiddleware.protect and twoFactorAuthController.%s",
    async (method, path, handlerName, routeName) => {
      const {
        twoFactorAuthRouter,
        generate2FASecret,
        verify2FACode,
        protect,
      } = await loadTwoFactorRouter();
      const handlers = {
        generate2FASecret,
        verify2FACode,
      };
      const server = await createServer((app) => {
        app.use("/2fa", twoFactorAuthRouter);
      });

      try {
        const result = await requestJson(server, `/2fa${path}`, {
          method,
        });

        expect(result.status).toBe(200);
        expect(result.body).toEqual({
          route: routeName,
          ok: true,
        });
        expect(protect).toHaveBeenCalledTimes(1);
        expect(handlers[handlerName]).toHaveBeenCalledTimes(1);
      } finally {
        await server.close();
      }
    },
  );
});
