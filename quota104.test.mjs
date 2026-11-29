import test from 'node:test';import assert from 'node:assert/strict';import {quota104} from './quota104.mjs';
const env={QUOTA_V104:'1',SUPABASE_URL:'https://example.supabase.co',SUPABASE_SECRET_KEY:'sb_secret_test_secret',GEMINI_CALL_UPPER_MICROWON:'500000'};
test('opt-in and defaults',()=>{assert.equal(quota104({}),null);assert.deepEqual(quota104(env).limits,{hour:10,day:15,week:70,month:200,photo:3,api:45,globalHour:300,globalDay:1000,globalApi:3000,apiHour:300,budgetWon:7000});});
test('server RPC sends estimated cost and propagates rejection',async()=>{let body;const q=quota104(env,async(url,opts)=>{assert.match(url,/quota_v104$/);body=JSON.parse(opts.body);return {ok:true,json:async()=>({ok:false,code:'USER_DAY',usage:{dayRemaining:0}})};});const r=await q.call('ip_'+'a'.repeat(64),'hint');assert.equal(r.code,'USER_DAY');assert.equal(body.p_cost,500000);assert.equal(body.p_limits.day,15);});
test('missing database fails closed',async()=>{await assert.rejects(quota104({QUOTA_V104:'1'}).call('id','status'));});
test('missing estimate blocks provider',async()=>{await assert.rejects(quota104({...env,GEMINI_CALL_UPPER_MICROWON:'0'}).call('id','api'));});
test('database failure fails closed',async()=>{await assert.rejects(quota104(env,async()=>({ok:false})).call('id','photo'));});
