import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = name => ({ type: Schema.Types.ObjectId, ref: name, required: true, index: true });
const text = { type: String, required: true, trim: true, maxlength: 120 };
const opts = { timestamps: true };
export const User = model('User', new Schema({ name: text, email: { ...text, unique: true, lowercase: true }, password: { type: String, required: true } }, opts));
export const Habit = model('Habit', new Schema({ userId: ref('User'), habitName: text, description: String, fullVersion: text, miniVersion: text,
  preferredTime: { type: String, default: '07:00' }, frequency: { type: String, default: 'weekly' },
  weekdays: { type: [{ type: Number, min: 0, max: 6 }], default: [0,1,2,3,4,5,6] }, status: { type: String, enum: ['active','inactive'], default: 'active' } }, opts));
const checkin = new Schema({ userId: ref('User'), habitId: ref('Habit'), date: text, status: { type: String, enum: ['done','mini','missed'], required: true },
  failureReason: { type: String, enum: ['Tired','Busy','Mood','Weather','Forgot','Other'] }, optionalNote: { type: String, maxlength: 300 } }, opts);
checkin.index({ habitId: 1, date: 1 }, { unique: true });
export const CheckIn = model('CheckIn', checkin);
export const Suggestion = model('Suggestion', new Schema({ userId: ref('User'), habitId: ref('Habit'), reason: String, detectedPattern: String,
  suggestedAction: String, change: Object, status: { type: String, enum: ['pending','accepted','ignored'], default: 'pending' } }, opts));
