import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, required: true, default: 25431 },
});

/**
 * Atomically initializes (if missing) and increments a named sequence counter.
 */
counterSchema.statics.getNextSequence = async function getNextSequence(
  name,
  seedStart = 25431
) {
  await this.updateOne(
    { _id: name },
    { $setOnInsert: { seq: seedStart } },
    { upsert: true }
  );
  const updated = await this.findByIdAndUpdate(
    name,
    { $inc: { seq: 1 } },
    { new: true }
  );
  return updated.seq;
};

export const Counter = mongoose.model('Counter', counterSchema);
