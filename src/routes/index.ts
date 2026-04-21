import { Router } from "express";

import { authRouter } from "./auth/auth.route";
import { twoFactorAuthRouter } from "./2FA/2fa.route";
import { userRouter } from "./user/user.route";
import { googleOauthRouter } from "./googleOauth/oauth.routre";

const router = Router();

router.use("/auth", authRouter);
router.use("/2fa", twoFactorAuthRouter);
router.use("/user", userRouter);
router.use("/auth/google", googleOauthRouter);

export { router };
