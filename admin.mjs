import {timingSafeEqual,createHash} from 'node:crypto';
export default async(req)=>{
 const out=(x,s=200)=>Response.json(x,{status:s,headers:{'Cache-Control':'no-store'}});
 if(req.method!=='POST')return out({},405);
 try{const b=await req.json(); const hash=x=>createHash('sha256').update(x).digest();
 if(!process.env.ADMIN_PASSWORD||typeof b.password!=='string'||!timingSafeEqual(hash(b.password),hash(process.env.ADMIN_PASSWORD)))return out({message:'رمز نامعتبر'},401);
 const r=await fetch(process.env.SUPABASE_URL+'/rest/v1/rpc/event_admin',{method:'POST',headers:{apikey:process.env.SUPABASE_SECRET_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_action:b.action,p_count:Number(b.count)||4})});
 if(!r.ok)return out({message:'خطای پایگاه داده'},503);return out(await r.json());
 }catch{return out({message:'خطای سامانه'},503)}
};
