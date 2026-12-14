import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    sequence: { type: Number, default: 0 },
  },
  { versionKey: false }
);

const Counter = mongoose.model('Counter', counterSchema);

// Atomically increments and returns the next number, so two simultaneous requests never get the same value.
export const getNextSequence = async (counterName) => {
  const counter = await Counter.findOneAndUpdate(
    { _id: counterName },
    { $inc: { sequence: 1 } },
    { returnDocument: 'after', upsert: true }
  );

  return counter.sequence;
};

export default Counter;
