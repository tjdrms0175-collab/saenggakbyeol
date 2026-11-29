// Test-only preload; no network or real keys.
const realFetch=globalThis.fetch;
globalThis.fetch=async(url,options={})=>{
  if (!String(url).startsWith('https://model.example/')) throw new Error('Unexpected outbound URL in private AI test');
  const payload=JSON.parse(options.body);
  if(payload.model!=='mock-model' || options.headers.Authorization!=='Bearer FAKE_CUSTOM_TEST_KEY') return new Response('{}',{status:400});
  const instructions=payload.messages[0].content;
  const isReview=instructions.includes('독립 검토자');
  if (Array.isArray(payload.messages[1].content)) return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({has_question:true,question:'12와 18의 최대공약수를 구하세요.',full_text:'12와 18의 최대공약수를 구하세요.',options:[],confidence:'high'})}}]}),{status:200});
  const output = isReview
    ? {approved:true,focus:'두 수의 최대공약수 찾기',safe_hint:'먼저 12의 약수를 하나씩 적고, 18에도 공통으로 들어 있는지 비교해 볼까요?',verdict:'uncertain',reason:'원문과 일치',private_final_answer:'6',answer_aliases:[],safe_to_show:true,contains_answer:false,contains_complete_solution:false}
    : {focus:'두 수의 최대공약수 찾기',given_facts:['12','18'],child_intent:'ask_hint',verdict:'uncertain',hint:'먼저 12의 약수를 하나씩 적고, 18에도 공통으로 들어 있는지 비교해 볼까요?',private_final_answer:'6',answer_aliases:[],step_goal:'약수 알아보기'};
  return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(output)}}]}),{status:200});
};
