import bcrypt from "bcryptjs";
import { LoggerService } from "../../services/logger-service/logger";
import { EnvironmentService } from "../../services/config-service/environment";

export class BcryptService {
  private static instance: BcryptService;
  private readonly environmentService = EnvironmentService.getInstance();
  private readonly saltRounds =
    this.environmentService.get("BCRYPT_SALT_ROUNDS") || 10;
  private readonly logger = LoggerService.getInstance();

  private constructor() {}

  public static getInstance(): BcryptService {
    if (!BcryptService.instance) {
      BcryptService.instance = new BcryptService();
    }
    return BcryptService.instance;
  }

  public async hashPassword(password: string): Promise<string> {
    this.logger.debug("Hashing password", { saltRounds: this.saltRounds });
    return await bcrypt.hash(password, this.saltRounds);
  }

  public async comparePassword(
    password: string,
    hash: string,
  ): Promise<boolean> {
    this.logger.debug("Comparing password", { saltRounds: this.saltRounds });
    return await bcrypt.compare(password, hash);
  }
}
