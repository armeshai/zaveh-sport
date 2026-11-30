export default async (req) => {
 const out=(x,s=200)=>Response.json(x,{status:s,headers:{'Cache-Control':'no-store'}});
 if(req.method!=='POST')return out({message:'روش نامعتبر'},405);
 try{
 const raw=await req.text(); if(raw.length>4096)return out({message:'درخواست نامعتبر'},400);
 const b=JSON.parse(raw); const keys=['first_name','last_name','national_code','mobile'];
 if(!keys.every(k=>typeof b[k]==='string'&&b[k].length<=100)||b.consent!==true)return out({message:'اطلاعات را کامل کنید'},400);
 const r=await fetch(process.env.SUPABASE_URL+'/rest/v1/rpc/register_participant',{method:'POST',headers:{apikey:process.env.SUPABASE_SECRET_KEY,'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(keys.map(k=>['p_'+k,b[k]])))});
 if(!r.ok)return out({message:'خطای ارتباط با سامانه'},503);
 return out(await r.json());
 }catch{return out({message:'خطای ارتباط با سامانه'},503)}
};
