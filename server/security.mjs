import { randomBytes, scrypt as derive, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt=promisify(derive);
export const token=()=>randomBytes(32).toString('hex');
export const digest=value=>createHash('sha256').update(value).digest('hex');
export async function passwordHash(password) {
 const salt=token(); return `${salt}:${Buffer.from(await scrypt(password,salt,64)).toString('hex')}`;
}
export async function verifyPassword(password, stored) {
 const [salt,hash]=stored.split(':');
 return timingSafeEqual(Buffer.from(hash,'hex'),Buffer.from(await scrypt(password,salt,64)));
}
export function fail(status,message){const e=new Error(message);e.statusCode=status;throw e;}
export function requireUser(req){if(!req.user)fail(401,'Vui lòng đăng nhập.');return req.user;}
export function requireRole(req,roles){const user=requireUser(req);if(!roles.includes(user.role))fail(403,'Không đủ quyền.');return user;}
export function cookie(reply,value,production){reply.setCookie('session',value,{path:'/',httpOnly:true,sameSite:'strict',secure:production,maxAge:60*60*24*7});}
