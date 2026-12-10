import { Schema } from 'mongoose';

const owner = { type: Schema.Types.ObjectId, required: true };

const userSchema = new Schema({
  name: { type: String, required: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false }
}, { timestamps: true });

const sessionSchema = new Schema({
  owner,
  tokenHash: { type: String, required: true, unique: true },
  csrfToken: { type: String, required: true },
  expiresAt: { type: Date, required: true }
});
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const activitySchema = new Schema({
  owner,
  movieId: { type: Number, required: true },
  title: { type: String, required: true, maxlength: 300 },
  posterPath: { type: String, default: null },
  watchlist: { type: Boolean, default: false },
  favourite: { type: Boolean, default: false },
  watched: { type: Boolean, default: false },
  watchedAt: { type: Date, default: null },
  rating: { type: Number, min: 1, max: 10, default: null },
  review: { type: String, maxlength: 2000, default: '' }
}, { timestamps: true });
activitySchema.index({ owner: 1, movieId: 1 }, { unique: true });

const listSchema = new Schema({
  owner,
  name: { type: String, required: true, maxlength: 80 },
  movieIds: { type: [Number], default: [] }
}, { timestamps: true });
listSchema.index({ owner: 1, createdAt: 1 });

export function getAccountModels(connection) {
  return Object.fromEntries(Object.entries({
    User: userSchema,
    Session: sessionSchema,
    Activity: activitySchema,
    FilmList: listSchema
  }).map(([name, schema]) => [name, connection.models[name] ?? connection.model(name, schema)]));
}
