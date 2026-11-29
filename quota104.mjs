import {storageConfig,UsageStorageError} from './supabase-usage.mjs';
export function quota104(env=process.env,fetchImpl=globalThis.fetch){
  if(env.QUOTA_V104!=='1')return null;
  const config=storageConfig(env);
  const n=(k,d)=>{const v=Number(env[k]??d);if(!Number.isSafeInteger(v)||v<1||v>10000000)throw Error('Invalid quota configuration: '+k);return v;};
  const limits={hour:n('AI_CLIENT_HOURLY_LIMIT',10),day:n('AI_CLIENT_DAILY_LIMIT',15),week:n('AI_CLIENT_WEEKLY_LIMIT',70),month:n('AI_CLIENT_MONTHLY_LIMIT',200),photo:n('AI_CLIENT_PHOTO_DAILY_LIMIT',3),api:n('GEMINI_CLIENT_DAILY_CALL_LIMIT',45),globalHour:n('AI_GLOBAL_HOURLY_LIMIT',300),globalDay:n('AI_GLOBAL_DAILY_LIMIT',1000),globalApi:n('GEMINI_DAILY_CALL_LIMIT',3000),apiHour:n('GEMINI_HOURLY_CALL_LIMIT',300),budgetWon:n('AI_MONTHLY_BUDGET_WON',7000)};
  // Conservative operator-specified reservation per API attempt, in micro-won.
  // No invented token price: if absent, refuse provider calls, not merely warn.
  const cost=Number(env.GEMINI_CALL_UPPER_MICROWON||0);
  return {limits,async call(id,action){
    if(!config || (action==='api'&&(!Number.isSafeInteger(cost)||cost<1||cost>1000000000)))throw new UsageStorageError();
    let r;try{r=await fetchImpl(config.base+'/rest/v1/rpc/quota_v104',{method:'POST',headers:{apikey:config.key,'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({p_client:id,p_action:action,p_limits:limits,p_cost:Number.isSafeInteger(cost)&&cost>0?cost:0}),signal:AbortSignal.timeout(5000),redirect:'error'});}catch{throw new UsageStorageError();}
    if(!r.ok)throw new UsageStorageError();
    let data;try{data=await r.json();}catch{throw new UsageStorageError();}
    if(typeof data?.ok!=='boolean'||!data.usage)throw new UsageStorageError();return data;
  }};
}
