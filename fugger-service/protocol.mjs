import {createHmac,timingSafeEqual} from 'node:crypto';
export function verifyToken(token,secret,now=Date.now()/1000){
  if(typeof token!=='string'||token.length>2048)throw Error('Ungültiges Ticket');
  const parts=token.split('.');if(parts.length!==2)throw Error('Ungültiges Ticket');
  const expected=createHmac('sha256',secret).update(parts[0]).digest(),supplied=Buffer.from(parts[1],'base64url');
  if(expected.length!==supplied.length||!timingSafeEqual(expected,supplied))throw Error('Ungültiges Ticket');
  const c=JSON.parse(Buffer.from(parts[0],'base64url'));
  if(c.game!=='fugger-ii'||!Number.isSafeInteger(c.room)||c.room<1||!Number.isSafeInteger(c.uid)||c.uid<1||!Number.isInteger(c.seat)||c.seat<1||c.seat>6||typeof c.host!=='boolean'||!Number.isFinite(c.exp)||c.exp<=now||c.exp>now+310)throw Error('Ungültiges oder abgelaufenes Ticket');
  return c;
}
