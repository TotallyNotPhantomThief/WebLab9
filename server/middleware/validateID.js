import mongoose from 'mongoose';
export function validateID(req, res, next) {
    if(!mongoose.isObjectIdOrHexString(req.params.id)){
        return res.status(400).json({error: 'Invalid ID'});
    }
    next();
}