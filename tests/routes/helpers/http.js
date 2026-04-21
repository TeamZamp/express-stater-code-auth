import http from "node:http";

import express from "express";
import cookieParser from "cookie-parser";

export const createServer = async (registerApp) => {
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  registerApp(app);

  const server = await new Promise((resolve) => {
    const instance = app.listen(0, () => resolve(instance));
  });

  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("Failed to resolve test server address");
  }

  return {
    host: "127.0.0.1",
    port: address.port,
    close: () =>
      new Promise((resolve, reject) => {
        if (typeof server.closeAllConnections === "function") {
          server.closeAllConnections();
        }

        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      }),
  };
};

export const requestJson = async (
  server,
  path,
  { method = "GET", body, headers = {} } = {},
) =>
  new Promise((resolve, reject) => {
    const payload = body !== undefined ? JSON.stringify(body) : undefined;

    const request = http.request(
      {
        host: server.host,
        port: server.port,
        path,
        method,
        headers: {
          Connection: "close",
          ...(payload
            ? {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(payload),
              }
            : {}),
          ...headers,
        },
      },
      (response) => {
        let rawBody = "";

        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          rawBody += chunk;
        });
        response.on("end", () => {
          let jsonBody = null;

          if (rawBody) {
            jsonBody = JSON.parse(rawBody);
          }

          resolve({
            response,
            status: response.statusCode ?? 500,
            body: jsonBody,
          });
        });
      },
    );

    request.on("error", reject);

    if (payload) {
      request.write(payload);
    }

    request.end();
  });
