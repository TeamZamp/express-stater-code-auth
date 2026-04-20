export type EnvSchema = {
  PORT: number;
  JWT_SECRET_ACESS: string;
  JWT_SECRET_REFRESH: string;
  DATABASE_URL: string;
  NODE_ENV: "development" | "production" | "test";
};
