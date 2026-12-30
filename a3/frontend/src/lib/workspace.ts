import type { DatasetInfo } from "./types";

type Saved = { info: DatasetInfo; file: File };

async function storage<T>(method: "getAll"|"get"|"put"|"delete", key?: string, item?: Saved) {
  const db = await new Promise<IDBDatabase>((resolve,reject)=>{
    const req = indexedDB.open("a3-device-workspace", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("files");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
  try {
    return await new Promise<T>((resolve,reject)=>{
      const tx = db.transaction("files", method === "put" || method === "delete" ? "readwrite":"readonly");
      const files = tx.objectStore("files");
      const req = method === "getAll" ? files.getAll() : method === "put" ? files.put(item,key!) :
        method === "delete" ? files.delete(key!) : files.get(key!);
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

export async function localFile(id:string) {
  const saved = await storage<Saved>("get",id);
  if (!saved) throw new Error("This file is no longer available.");
  return saved.file;
}

export async function workspace(endpoint:string, options:RequestInit, signal?:AbortSignal):Promise<Response>{
  const url = new URL(endpoint, location.origin);
  const [, , ,resource,id,operation,sub] = url.pathname.split("/");
  if(resource === "auth" && id === "me"){
    const health = await fetch("/api/compute",{signal,cache:"no-store"});
    if(!health.ok) return health;
    return Response.json({id:"device",full_name:"Device workspace",email:"",role:"owner",org_id:null,mode:"device"});
  }
  if(resource === "datasets" && !id){
    const list = await storage<Saved[]>("getAll");
    return Response.json(list.map(r=>r.info).sort((a,b)=>b.created_at!.localeCompare(a.created_at!)));
  }
  const body = typeof options.body === "string" ? JSON.parse(options.body) : {};
  const action = resource === "datasets" ? sub || operation || id : id;
  const fresh = resource === "datasets" && (id === "upload" || id === "sample");
  const key = resource === "datasets" ? id : body.dataset_id;
  const saved = !fresh && key ? await storage<Saved>("get",key) : undefined;
  if(!fresh && !saved){
    if(action==="chat") return Response.json({reply:"Choose a dataset first so I can answer questions about its contents.",suggested_view:"datasets",suggested_action:"Open datasets"});
    return Response.json({detail:"Dataset unavailable on this device."},{status:404});
  }
  if(saved && !operation && resource === "datasets"){
    if(options.method==="DELETE"){
      await storage("delete",key);
      return new Response(null,{status:204});
    }
    if(options.method==="PATCH"){
      saved.info.name = body.name;
      saved.info.description = body.description;
      await storage("put",key,saved);
    }
    return Response.json(saved.info);
  }
  const duplicate = action === "duplicate";
  let file = saved?.file;
  let result;
  if(!duplicate){
    const form = options.body instanceof FormData ? options.body : new FormData();
    if(file) form.set("file",file);
    form.set("options", JSON.stringify(body));
    url.searchParams.set("action",id === "sample" ? "sample" : action);
    if(id==="sample") url.searchParams.set("sample",operation);
    const response = await fetch("/api/compute?"+url.searchParams,{method:"POST",body:form,signal});
    if(!response.ok || (!fresh && action!=="clean")) return response;
    result = await response.json();
    if(id === "upload") file = form.get("file") as File;
    else file = new File([result.text], result.name || "cleaned.csv", {type:"text/csv"});
  } else result = saved!.info;
  if(!file) throw Error("Missing input file");
  const info: DatasetInfo = {
    id:crypto.randomUUID(),org_id:"device",created_at:new Date().toISOString(),
    name: duplicate ? saved!.info.name+" copy" : action==="clean" ? saved!.info.name+" · Cleaned" : file.name,
    size_bytes:file.size,file_type:file.name.split(".").pop()!.toLowerCase(),
    row_count:result.row_count,col_count:result.col_count,health_score:result.health_score,
    is_cleaned:action==="clean" || !!saved?.info.is_cleaned,parent_dataset_id:saved?.info.id
  };
  await storage("put",info.id,{info,file});
  return Response.json(info);
}
