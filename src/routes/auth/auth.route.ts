import { Router } from "express";

import { authController } from "../../controller/auth/auth.controller";

const authRouter = Router();

authRouter.post("/register", authController.register);
authRouter.put("/verify-email", authController.verifyEmail);

export { authRouter };
