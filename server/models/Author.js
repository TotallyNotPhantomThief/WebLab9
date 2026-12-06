import mongoose from 'mongoose';
export function transformJSON(doc,ret){
    ret.id = ret._.id.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.passwordHash;
    return ret;
}
const currentYear = () => new Date().getFullYear();
const authorSchema = new mongoose.Schema(
{
  name: {
  type: String,
  required: [true, 'name is required'],
  trim: true,
  minLength: [1, 'name must be between 1 and 100 charatecers.'],
  maxLenght: [100, 'name must be between 1 and 100 charatecers.'],
  unique: true,
  },
  born: {
    type: Number,
    min: [1000, 'born date must be betweeen 1000 and current year'],
    validate: {
        validator: (value) =>
            value === null || value === undefined ||
        (Number.isInteger(value)&& value <= currentYear()),
     message: 'born date must be betweeen 1000 and current year',
    },
  },
},
{
    timestamps: true,
    strict: true,
    toJSON: { transform: transformJSON },
}
);
export default mongoose.model('Author', authorSchema);