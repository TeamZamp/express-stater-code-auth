import { app } from "./src/app/app";
import { DatabaseService } from "./src/services/db-service/db";
import { EnvironmentService } from "./src/services/config-service/environment";
import { LoggerService } from "./src/services/logger-service/logger";
import { startWorkers } from "./src/worker";

async function startServer() {
  const logger = LoggerService.getInstance();
  const envService = EnvironmentService.getInstance();
  const dbService = DatabaseService.getInstance();

  await dbService.connect();
  startWorkers();
  logger.info("Now starting server...", {
    nodeEnv: envService.get("NODE_ENV"),
  });

  const port = envService.get("PORT");
  app.listen(port, () => {
    logger.info(`Server is running on port ${port}`);
  });
}
startServer().catch((err) => {
  const logger = LoggerService.getInstance();
  logger.error("Failed to start server", {
    error: err instanceof Error ? err.message : "Unknown error",
    stack: err instanceof Error ? err.stack : undefined,
  });
  process.exit(1);
});
