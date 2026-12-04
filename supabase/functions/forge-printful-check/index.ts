Deno.serve(async (req) => {
 const reply=(status:number,data:unknown)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
 if(req.method!=="GET") return reply(405,{error:"Read only"});
 const auth=req.headers.get("Authorization");
 if(!auth) return reply(401,{error:"Unauthorized"});
 // Restrict this diagnostic to the project's server-side service credential.
 const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!service || auth!=="Bearer "+service) return reply(403,{error:"Forbidden"});
 const token=Deno.env.get("PRINTFUL_API_TOKEN");
 if(!token) return reply(503,{error:"Printful secret missing"});
 try {
 const r=await fetch("https://api.printful.com/store",{headers:{Authorization:"Bearer "+token},signal:AbortSignal.timeout(10000),redirect:"error"});
 return reply(r.ok?200:502,{connected:r.ok,provider_status:r.status});
 } catch {return reply(502,{connected:false,error:"Provider unavailable"});}
});