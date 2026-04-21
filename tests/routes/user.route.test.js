import { beforeEach, describe, expect, test, jest } from "@jest/globals";

import { createServer, requestJson } from "./helpers/http.js";

const createRateLimitServiceMock = () => ({
  getAuthRateLimit: () => (_req, _res, next) => next(),
  getGeneralRateLimit: () => (_req, _res, next) => next(),
});

const loadUserRouter = async () => {
  const getProfile = jest.fn((req, res) =>
    res.status(200).json({
      route: "profile",
      ok: true,
      user: req.user,
    }),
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
  const authorizeHandler = jest.fn((_req, _res, next) => next());
  const authorize = jest.fn(() => authorizeHandler);

  await jest.unstable_mockModule(
    "../../.jest-dist/src/services/rate-limit/rate-limit.js",
    () => ({
      RateLimitService: {
        getInstance: () => createRateLimitServiceMock(),
      },
    }),
  );

  await jest.unstable_mockModule(
    "../../.jest-dist/src/controller/user/user.controller.js",
    () => ({
      userController: {
        getProfile,
      },
    }),
  );

  await jest.unstable_mockModule(
    "../../.jest-dist/src/middleware/auth.middleware.js",
    () => ({
      authMiddleware: {
        protect,
        authorize,
      },
    }),
  );

  const { userRouter } = await import(
    "../../.jest-dist/src/routes/user/user.route.js"
  );

  return {
    userRouter,
    getProfile,
    protect,
    authorize,
    authorizeHandler,
  };
};

beforeEach(() => {
  jest.resetModules();
});

describe("userRouter", () => {
  test("wires GET /profile through auth middleware and userController.getProfile", async () => {
    const { userRouter, getProfile, protect, authorize, authorizeHandler } =
      await loadUserRouter();
    const server = await createServer((app) => {
      app.use("/user", userRouter);
    });

    try {
      const result = await requestJson(server, "/user/profile");

      expect(result.status).toBe(200);
      expect(result.body).toEqual(
        expect.objectContaining({
          route: "profile",
          ok: true,
          user: expect.objectContaining({
            userId: "user-1",
            role: "user",
          }),
        }),
      );
      expect(protect).toHaveBeenCalledTimes(1);
      expect(authorize).toHaveBeenCalledWith("user");
      expect(authorizeHandler).toHaveBeenCalledTimes(1);
      expect(getProfile).toHaveBeenCalledTimes(1);
    } finally {
      await server.close();
    }
  });
});
