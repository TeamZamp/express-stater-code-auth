import { beforeEach, describe, expect, test, jest } from "@jest/globals";

const createRateLimitServiceMock = () => ({
  getAuthRateLimit: () => (_req, _res, next) => next(),
  getGeneralRateLimit: () => (_req, _res, next) => next(),
});

const loadAuthRouter = async () => {
  const handlers = {
    register: jest.fn(),
    verifyEmail: jest.fn(),
    login: jest.fn(),
    resendVerificationEmail: jest.fn(),
    refreshHandeller: jest.fn(),
    logout: jest.fn(),
    forgotPassword: jest.fn(),
    resetPassword: jest.fn(),
  };

  await jest.unstable_mockModule(
    "../../.jest-dist/src/services/rate-limit/rate-limit.js",
    () => ({
      RateLimitService: {
        getInstance: () => createRateLimitServiceMock(),
      },
    }),
  );

  await jest.unstable_mockModule(
    "../../.jest-dist/src/controller/auth/auth.controller.js",
    () => ({
      authController: handlers,
    }),
  );

  const { authRouter } = await import(
    "../../.jest-dist/src/routes/auth/auth.route.js"
  );

  return {
    authRouter,
    handlers,
  };
};

const getRouteLayer = (router, method, path) => {
  const normalizedMethod = method.toLowerCase();

  return router.stack.find(
    (layer) =>
      layer.route?.path === path && layer.route.methods?.[normalizedMethod],
  );
};

beforeEach(() => {
  jest.resetModules();
});

describe("authRouter", () => {
  test("registers auth rate-limit middleware once", async () => {
    const { authRouter } = await loadAuthRouter();

    const middlewareLayers = authRouter.stack.filter((layer) => !layer.route);

    expect(middlewareLayers).toHaveLength(1);
  });

  test.each([
    ["POST", "/register", "register"],
    ["GET", "/verify-email", "verifyEmail"],
    ["POST", "/login", "login"],
    ["POST", "/resend-verification", "resendVerificationEmail"],
    ["POST", "/refresh-token", "refreshHandeller"],
    ["POST", "/logout", "logout"],
    ["POST", "/forgot-password", "forgotPassword"],
    ["POST", "/reset-password", "resetPassword"],
  ])("wires %s %s to authController.%s", async (method, path, handlerName) => {
    const { authRouter, handlers } = await loadAuthRouter();
    const routeLayer = getRouteLayer(authRouter, method, path);

    expect(routeLayer).toBeDefined();
    expect(routeLayer.route.stack).toHaveLength(1);
    expect(routeLayer.route.stack[0].handle).toBe(handlers[handlerName]);
  });
});
