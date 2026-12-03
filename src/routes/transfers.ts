import type {FastifyInstance,FastifyReply,FastifyRequest} from "fastify";
import {randomUUID,createHash} from "node:crypto";
import path from "node:path";
import fs from "node:fs";
import {mkdir,unlink} from "node:fs/promises";
import {pipeline} from "node:stream/promises";
import {query} from "../db.js";
import {config} from "../config.js";
import {recordTransferEvent} from "../transfer-events.js";
import type {TransferRow} from "../types.js";
import {SESSION_COOKIE_NAME,getAuthenticatedUser} from "../auth.js";
import { b2StorageEnabled, deleteObject, getObjectStream, isB2ObjectPath, makeObjectKey, uploadObject } from "../storage.js";

type TransferStatsRow = TransferRow & { view_count?: number | string; download_count?: number | string; recipient_display_name?: string | null; recipient_username?: string | null; recipient_email?: string | null };
type ReceivedTransferRow = TransferRow & {
 sender_display_name:string;
 sender_username:string|null;
 sender_email:string;
};

function publicTransfer(row:TransferStatsRow){
 return {
  id:row.id,filename:row.filename,filesize:Number(row.filesize),status:row.status,
  createdAt:row.created_at,uploadedAt:row.uploaded_at,expiresAt:row.expires_at,
  downloadUrl:row.status==="completed"?config.publicBaseUrl+"/transfers/"+row.id+"/download":null,
  shareUrl:row.share_token?config.publicBaseUrl+"/share/"+row.share_token:null,
  sha256:row.sha256,
  viewCount:Number(row.view_count??0),downloadCount:Number(row.download_count??0),
  recipientName:row.recipient_display_name??null,recipientUsername:row.recipient_username??null,recipientEmail:row.recipient_email??null
 };
}

async function requireUser(request:FastifyRequest,reply:FastifyReply){
 const user=await getAuthenticatedUser(request.cookies?.[SESSION_COOKIE_NAME]);
 if(!user){reply.code(401).send({error:"Please log in to access this transfer."});return null;}
 return user;
}

async function ownedTransfer(id:string,userId:string){
 const r=await query<TransferRow>("SELECT * FROM transfers WHERE id=$1 AND user_id=$2",[id,userId]);
 return r.rows[0];
}

async function accessibleTransfer(id:string,userId:string){
 const r=await query<TransferRow>(
  "SELECT * FROM transfers WHERE id=$1 AND (user_id=$2 OR recipient_user_id=$2)",
  [id,userId]
 );
 return r.rows[0];
}

function safeName(name:string){return name.replace(/[\r\n"\\]/g,"_").slice(0,255);}

async function hashFile(filePath:string):Promise<string>{
 const hash=createHash("sha256");
 for await(const chunk of fs.createReadStream(filePath))hash.update(chunk);
 return hash.digest("hex");
}

async function sendFile(reply:FastifyReply,row:TransferRow){
 if(row.status!=="completed"||!row.storage_path)return reply.code(410).send({error:"This file is no longer available."});
 if(row.expires_at&&new Date(row.expires_at)<new Date())return reply.code(410).send({error:"This file has expired."});
 if(isB2ObjectPath(row.storage_path)){
  try{
   const stream=await getObjectStream(row.storage_path);
   reply.header("Content-Type",row.mime_type??"application/octet-stream");
   reply.header("Content-Disposition",'attachment; filename="'+safeName(row.filename)+'"');
   reply.header("Content-Length",String(row.filesize));
   return reply.send(stream);
  }catch{return reply.code(404).send({error:"The stored file is missing from cloud storage."});}
 }
 if(!fs.existsSync(row.storage_path))return reply.code(404).send({error:"The stored file is missing from the server."});
 reply.header("Content-Type",row.mime_type??"application/octet-stream");
 reply.header("Content-Disposition",'attachment; filename="'+safeName(row.filename)+'"');
 reply.header("Content-Length",String(row.filesize));
 return reply.send(fs.createReadStream(row.storage_path));
}

export async function transferRoutes(app:FastifyInstance):Promise<void>{
 app.get("/transfers",async(request,reply)=>{
  const user=await requireUser(request,reply);if(!user)return;
  await query("UPDATE transfers SET status='expired' WHERE user_id=$1 AND expires_at<=NOW() AND status IN ('pending','completed')",[user.id]);
  const r=await query<TransferStatsRow>(
   `SELECT t.*, recipient.display_name AS recipient_display_name,
      recipient.username AS recipient_username, recipient.email AS recipient_email,
      (SELECT COUNT(*)::int FROM transfer_events e WHERE e.transfer_id=t.id AND e.event_type='view') AS view_count,
      (SELECT COUNT(*)::int FROM transfer_events e WHERE e.transfer_id=t.id AND e.event_type='download') AS download_count
    FROM transfers t LEFT JOIN users recipient ON recipient.id=t.recipient_user_id
    WHERE t.user_id=$1 ORDER BY t.created_at DESC LIMIT 100`,
   [user.id]
  );
  return {transfers:r.rows.map(publicTransfer)};
 });

 app.get("/transfers/received",async(request,reply)=>{
  const user=await requireUser(request,reply);if(!user)return;
  await query("UPDATE transfers SET status='expired' WHERE recipient_user_id=$1 AND expires_at<=NOW() AND status='completed'",[user.id]);
  const r=await query<ReceivedTransferRow>(
   `SELECT t.*,u.display_name AS sender_display_name,u.username AS sender_username,u.email AS sender_email
    FROM transfers t
    JOIN users u ON u.id=t.user_id
    WHERE t.recipient_user_id=$1 AND t.status='completed'
    ORDER BY t.created_at DESC LIMIT 100`,
   [user.id]
  );
  return {
   transfers:r.rows.map(row=>({
    ...publicTransfer(row),
    senderName:row.sender_display_name,
    senderUsername:row.sender_username,
    senderEmail:row.sender_email
   }))
  };
 });

 app.get<{Querystring:{identifier?:string}}>("/users/lookup",async(request,reply)=>{
  const user=await requireUser(request,reply);if(!user)return;
  const identifier=typeof request.query.identifier==="string"?request.query.identifier.trim().toLowerCase().replace(/^@/,""):"";
  if(!identifier||identifier.length>254)return reply.code(400).send({error:"Enter a username or email address."});
  const found=await query<{id:string;display_name:string;username:string|null}>(
   "SELECT id,display_name,username FROM users WHERE LOWER(email)=$1 OR LOWER(username)=$1 LIMIT 1",
   [identifier]
  );
  const recipient=found.rows[0];
  if(!recipient)return reply.code(404).send({error:"No RAVEN account was found with that username or email."});
  if(recipient.id===user.id)return reply.code(400).send({error:"You cannot send a file to your own account."});
  return {user:{id:recipient.id,displayName:recipient.display_name,username:recipient.username}};
 });

 app.post<{Body:{filename?:string;filesize?:number;recipientIdentifier?:string}}>("/transfers",async(request,reply)=>{
  const user=await requireUser(request,reply);if(!user)return;
  const filename=request.body?.filename?.trim();
  const filesize=request.body?.filesize??0;
  const recipientIdentifier=typeof request.body?.recipientIdentifier==="string"?request.body.recipientIdentifier.trim().toLowerCase().replace(/^@/,""):"";
  if(!filename||filename.length>255)return reply.code(400).send({error:"A filename between 1 and 255 characters is required."});
  if(!Number.isSafeInteger(filesize)||filesize<0||filesize>config.maxFileSizeBytes)return reply.code(400).send({error:"Invalid file size."});

  let recipientId:string|null=null;
  if(recipientIdentifier){
   const isEmail=/^[^@ ]+@[^@ ]+[.][^@ ]+$/.test(recipientIdentifier);
   const isUsername=/^[a-z0-9_]{3,20}$/.test(recipientIdentifier);
   if(recipientIdentifier.length>254||(!isEmail&&!isUsername)){
    return reply.code(400).send({error:"Enter a valid username or email address."});
   }
   const recipient=await query<{id:string}>(
    "SELECT id FROM users WHERE LOWER(email)=$1 OR LOWER(username)=$1 LIMIT 1",
    [recipientIdentifier]
   );
   if(!recipient.rows[0])return reply.code(404).send({error:"No RAVEN account was found with that username or email."});
   if(recipient.rows[0].id===user.id)return reply.code(400).send({error:"You cannot send a transfer to your own account."});
   recipientId=recipient.rows[0].id;
  }

  const expires=new Date(Date.now()+config.expiryHours*3600000);
  const r=await query<TransferRow>(
   "INSERT INTO transfers(user_id,recipient_user_id,filename,filesize,status,expires_at) VALUES($1,$2,$3,$4,'pending',$5) RETURNING *",
   [user.id,recipientId,filename,filesize,expires]
  );
  return reply.code(201).send({message:"Transfer session created.",transfer:publicTransfer(r.rows[0])});
 });

 app.post<{Params:{id:string}}>("/transfers/:id/upload",async(request,reply)=>{
  const user=await requireUser(request,reply);if(!user)return;
  const transfer=await ownedTransfer(request.params.id,user.id);
  if(!transfer)return reply.code(404).send({error:"Transfer not found."});
  if(transfer.status!=="pending")return reply.code(409).send({error:"This transfer is not pending."});
  if(transfer.expires_at&&new Date(transfer.expires_at)<new Date())return reply.code(410).send({error:"This transfer has expired."});
  const part=await request.file({limits:{fileSize:config.maxFileSizeBytes,files:1}});
  if(!part)return reply.code(400).send({error:"Attach a file using the multipart field name 'file'."});
  const name=path.basename(part.filename).replace(/[\r\n"]/g,"_").slice(0,255);
  const diskName=randomUUID()+path.extname(name).slice(0,20);
  await mkdir(config.storageDir,{recursive:true});
  const destination=path.join(config.storageDir,diskName);
  try{
   await pipeline(part.file,fs.createWriteStream(destination,{flags:"wx"}));
   if(part.file.truncated){
    await unlink(destination).catch(()=>undefined);
    return reply.code(413).send({error:"File exceeds the configured upload limit."});
   }
   const stat=await fs.promises.stat(destination);
   const storedPath=b2StorageEnabled()
    ? await uploadObject(makeObjectKey("transfers",transfer.id,"payload"),fs.createReadStream(destination),part.mimetype,stat.size)
    : destination;
   const token=randomUUID();
   const updated=await query<TransferRow>(
    "UPDATE transfers SET filename=$3,filesize=$4,storage_path=$5,mime_type=$6,sha256=$7,uploaded_at=NOW(),status='completed',share_token=CASE WHEN recipient_user_id IS NULL THEN $8::uuid ELSE NULL::uuid END WHERE id=$1 AND user_id=$2 AND status='pending' RETURNING *",
    [transfer.id,user.id,name,stat.size,storedPath,part.mimetype,await hashFile(destination),token]
   );
   if(!updated.rows[0]){
    if(isB2ObjectPath(storedPath)) await deleteObject(storedPath).catch(()=>undefined);
    await unlink(destination).catch(()=>undefined);
    return reply.code(409).send({error:"Transfer changed before upload completed."});
   }
   if(isB2ObjectPath(storedPath)) await unlink(destination).catch(()=>undefined);
   return reply.code(201).send({
    message:"File uploaded successfully.",
    transfer:publicTransfer(updated.rows[0]),
    shareUrl:updated.rows[0].share_token?config.publicBaseUrl+"/share/"+updated.rows[0].share_token:null
   });
  }catch(error){
   await unlink(destination).catch(()=>undefined);
   if(part.file.truncated)return reply.code(413).send({error:"File exceeds the configured upload limit."});
   throw error;
  }
 });
 app.get<{Params:{id:string}}>("/transfers/:id",async(request,reply)=>{
  const user=await requireUser(request,reply);if(!user)return;
  const row=await accessibleTransfer(request.params.id,user.id);
  if(!row)return reply.code(404).send({error:"Transfer not found."});
  return {transfer:publicTransfer(row)};
 });

 app.get<{Params:{id:string}}>("/transfers/:id/download",async(request,reply)=>{
  const user=await requireUser(request,reply);if(!user)return;
  const row=await accessibleTransfer(request.params.id,user.id);
  if(!row)return reply.code(404).send({error:"Transfer not found."});
  return sendFile(reply,row);
 });

 app.get<{Params:{token:string}}>("/share/:token/download",async(request,reply)=>{
  const r=await query<TransferRow>("SELECT * FROM transfers WHERE share_token=$1",[request.params.token]);
  const row=r.rows[0];
  if(!row)return reply.code(404).send({error:"Share link not found."});
  if(row.status==="completed"&&(!row.expires_at||new Date(row.expires_at)>new Date())){
   await recordTransferEvent(row.id,"view");
   await recordTransferEvent(row.id,"download");
  }
  return sendFile(reply,row);
 });

  app.get<{Params:{token:string}}>("/share/:token",async(request,reply)=>{
  const r=await query<TransferRow>("SELECT * FROM transfers WHERE share_token=$1",[request.params.token]);
  const row=r.rows[0];
  if(!row)return reply.code(404).send({error:"Share link not found."});
  if(row.status==="completed"&&(!row.expires_at||new Date(row.expires_at)>new Date())){
   await recordTransferEvent(row.id,"view");
   await recordTransferEvent(row.id,"download");
  }
  return sendFile(reply,row);
 });

  app.post<{Params:{id:string}}>("/transfers/:id/revoke-link",async(request,reply)=>{
   const user=await requireUser(request,reply);if(!user)return;
   const result=await query<TransferRow>(
    `UPDATE transfers SET status='revoked',expires_at=NOW()
     WHERE id=$1 AND user_id=$2 AND recipient_user_id IS NULL
       AND share_token IS NOT NULL AND status='completed'
     RETURNING *`,
    [request.params.id,user.id]
   );
   if(!result.rows[0])return reply.code(404).send({error:"Active share link not found."});
   return {message:"Share link revoked.",transfer:publicTransfer(result.rows[0])};
  });

  app.post<{Params:{id:string};Body:{expiryHours?:number}}>("/transfers/:id/expiry",async(request,reply)=>{
   const user=await requireUser(request,reply);if(!user)return;
   const expiryHours=request.body?.expiryHours;
   const allowed=[1,24,72,168,720];
   if(!Number.isSafeInteger(expiryHours)||!allowed.includes(Number(expiryHours))){
    return reply.code(400).send({error:"Choose an expiry of 1 hour, 1 day, 3 days, 7 days, or 30 days."});
   }
   const result=await query<TransferRow>(
    `UPDATE transfers SET expires_at=NOW()+($3::int * INTERVAL '1 hour')
     WHERE id=$1 AND user_id=$2 AND recipient_user_id IS NULL
       AND share_token IS NOT NULL AND status='completed'
       AND (expires_at IS NULL OR expires_at>NOW())
     RETURNING *`,
    [request.params.id,user.id,expiryHours]
   );
   if(!result.rows[0])return reply.code(404).send({error:"Active share link not found. Expired or revoked links cannot be extended."});
   return {message:"Share link expiry updated.",transfer:publicTransfer(result.rows[0])};
  });

}
