import jwt from 'jsonwebtoken';
import User from '../models/User.js';
function unauthorized(res) {
    res.set('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ error: 'Unauthorized' });
}
export async function requireAuth( req, res, next){
    const header = req.get('Authorization');
    if(!header || !header.startsWith('Bearer ')){
        return unauthorized(res);
    }
    const token = header.slice('Bearer '.length).trim();
    if(!token=== ''){
        return unauthorized(res);
    }
    let payload;    
    try{
        payload = jwt.verify(token, process.env.JWT_SECRET,{algorithms: ['HS256']});
    }catch(err){
        return unauthorized(res);
    }
try{
    const user = await User.findById(payload.sub);
    if(!user){
        return unauthorized(res);
    }
    req.user = user;
    next();
}catch(err){
    next(err);
}   
}
export function requireRole(...roles){
    return (req, res, next) => {
        if(!req.user || !roles.includes(req.user.role)){
            return res.status(403).json({error: 'Forbidden'});
        }
        next();
    };  
}
export function signToken(user){
    return jwt.sign( {sub: user.id, role: user.role},
        process.env.JWT_SECRET,
        {algorithm: 'HS256', expiresIn: process.env.JWT_EXPIRES_IN || '1h'}
    )
}