import { beforeEach, describe, expect, test, jest } from "@jest/globals";

import { createServer, requestJson } from "./helpers/http.js";

const createRateLimitServiceMock = () => ({
  getAuthRateLimit: () => (_req, _res, next) => next(),
  getGeneralRateLimit: () => (_req, _res, next) => next(),
});

const loadGoogleOauthRouter = async () => {
  const googleAuthStart = jest.fn((_req, res) =>
    res.status(200).json({ route: "google-start", ok: true }),
  );
  const googleAuthCallback = jest.fn((_req, res) =>
    res.status(200).json({ route: "google-callback", ok: true }),
  );

  await jest.unstable_mockModule(
    "../../.jest-dist/src/services/rate-limit/rate-limit.js",
    () => ({
      RateLimitService: {
        getInstance: () => createRateLimitServiceMock(),
      },
    }),
  );

  await jest.unstable_mockModule(
    "../../.jest-dist/src/controller/googleOauth/oauth.controller.js",
    () => ({
      GoogleOAuthController: {
        getInstance: () => ({
          googleAuthStart,
          googleAuthCallback,
        }),
      },
    }),
  );

  const { googleOauthRouter } = await import(
    "../../.jest-dist/src/routes/googleOauth/oauth.routre.js"
  );

  return {
    googleOauthRouter,
    googleAuthStart,
    googleAuthCallback,
  };
};

beforeEach(() => {
  jest.resetModules();
});

describe("googleOauthRouter", () => {
  test.each([
    ["GET", "/start", "googleAuthStart", "google-start"],
    ["GET", "/callback?code=test-code", "googleAuthCallback", "google-callback"],
  ])(
    "wires %s %s to GoogleOAuthController.%s",
    async (method, path, handlerName, routeName) => {
      const { googleOauthRouter, googleAuthStart, googleAuthCallback } =
        await loadGoogleOauthRouter();
      const handlers = {
        googleAuthStart,
        googleAuthCallback,
      };
      const server = await createServer((app) => {
        app.use("/auth/google", googleOauthRouter);
      });

      try {
        const result = await requestJson(server, `/auth/google${path}`, {
          method,
        });

        expect(result.status).toBe(200);
        expect(result.body).toEqual({
          route: routeName,
          ok: true,
        });
        expect(handlers[handlerName]).toHaveBeenCalledTimes(1);
      } finally {
        await server.close();
      }
    },
  );
});
