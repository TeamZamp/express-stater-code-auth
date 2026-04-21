import { Router } from "express";

import { authRouter } from "./auth/auth.route";
import { userRouter } from "./user/user.route";
import { googleOauthRouter } from "./googleOauth/oauth.routre";

const router = Router();

router.use("/auth", authRouter);
router.use("/user", userRouter);
router.use("/auth/google", googleOauthRouter);

export { router };
