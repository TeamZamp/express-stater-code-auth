import { TestModel } from "./models/test";

export const dbModels = { Test: TestModel } as const;

export type DbModelName = keyof typeof dbModels;

export { TestModel };
