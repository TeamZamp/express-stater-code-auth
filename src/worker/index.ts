import { LoggerService } from "../services/logger-service/logger";
import "./sendEmail/sendEmail.worker";

const logger = LoggerService.getInstance().withService("worker-bootstrap");

export const startWorkers = (): void => {
  logger.info("BullMQ workers started");
};
