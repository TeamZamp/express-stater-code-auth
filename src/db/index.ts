import { UserModel } from "./models/user.model";

export const dbModels = { User: UserModel } as const;

export type DbModelName = keyof typeof dbModels;

export { UserModel };
