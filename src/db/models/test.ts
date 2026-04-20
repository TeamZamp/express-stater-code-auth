import mongoose from "mongoose";
import type { Document, Model } from "mongoose";

export interface ITest extends Document {
  name: string;
  value: number;
}

const testSchema = new mongoose.Schema<ITest>(
  {
    name: { type: String, required: true },
    value: { type: Number, required: true },
  },
  { timestamps: true },
);

export const TestModel: Model<ITest> = mongoose.model<ITest>(
  "Test",
  testSchema,
);
