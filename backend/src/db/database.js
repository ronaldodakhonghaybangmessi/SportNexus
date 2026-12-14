import '../config.js';
import mongoose from 'mongoose';
import { Counter } from './models.js';

const DEFAULT_MONGODB_URI = 'mongodb://127.0.0.1:27018/sportnexus?replicaSet=rs0';

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI || DEFAULT_MONGODB_URI;
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  await Promise.all(Object.values(mongoose.models).map((model) => model.createIndexes()));
}

export async function runInTransaction(callback) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      result = await callback(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

export async function nextId(name, session) {
  const counter = await Counter.findOneAndUpdate(
    { name },
    { $inc: { sequence: 1 } },
    { returnDocument: 'after', upsert: true, session }
  ).lean();
  return counter.sequence;
}

export async function setCounterAtLeast(name, value, session) {
  await Counter.updateOne({ name }, { $max: { sequence: value } }, { upsert: true, session });
}
