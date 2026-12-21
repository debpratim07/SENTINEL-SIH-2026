import test from 'node:test'
import assert from 'node:assert/strict'
import { extractReportIntelligence, intelligenceConfig, GROQ_ENDPOINT, GROQ_MODEL, GROQ_INPUT_CHAR_LIMIT } from './intelligence.ts'
import type { ScheduleActivity } from '../src/lib/connected-types.ts'

const activities:ScheduleActivity[]=[{id:'00000000-0000-4000-8000-000000000001',project_id:'p',schedule_version_id:'v',external_id:'P-204',parent_id:null,level:'L6',name:'Pump alignment',discipline:'Mechanical',area:'Utility',equipment_ref:'P-204',planned_start:null,planned_finish:null}]
const text='Pump P-204 alignment started on 2026-08-24.'

test('missing provider configuration is explicit and uses deterministic extraction',async()=>{
  assert.equal(intelligenceConfig({}),null)
  const result=await extractReportIntelligence({text,reportDate:'2026-08-28',activities,config:null})
  assert.equal(result.aiStatus,'unavailable')
  assert.equal(result.method,'deterministic')
  assert.equal(result.candidates.length,1)
})

test('valid provider output is schema validated and source grounded',async()=>{
  const fetchImpl=async()=>new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({candidates:[{event_type:'start',actual_date:'2026-08-24',source_quote:text,source_location:'Line 1',suggested_activity_id:activities[0].id,suggestion_reason:'Exact reference',confidence:.98}]})}}]}),{status:200,headers:{'Content-Type':'application/json'}})
  const result=await extractReportIntelligence({text,reportDate:'2026-08-28',activities,config:{endpoint:'https://provider.invalid',key:'secret',model:'model'},fetchImpl:fetchImpl as typeof fetch})
  assert.equal(result.aiStatus,'used')
  assert.equal(result.method,'ai')
  assert.equal(result.candidates[0].source_quote,text)
})

test('malformed provider output cannot become a fake success',async()=>{
  const fetchImpl=async()=>new Response(JSON.stringify({choices:[{message:{content:'not json'}}]}),{status:200,headers:{'Content-Type':'application/json'}})
  const result=await extractReportIntelligence({text,reportDate:'2026-08-28',activities,config:{endpoint:'https://provider.invalid',key:'secret',model:'model'},fetchImpl:fetchImpl as typeof fetch})
  assert.equal(result.aiStatus,'failed')
  assert.equal(result.method,'deterministic')
  assert.match(result.warnings.at(-1)??'',/malformed JSON/)
})

test('provider timeout is explicit and safely falls back without fake AI success',async()=>{
  const fetchImpl=async()=>{throw new Error('provider timeout')}
  const result=await extractReportIntelligence({text,reportDate:'2026-08-28',activities,config:{endpoint:'https://provider.invalid',key:'secret',model:'model'},fetchImpl:fetchImpl as typeof fetch})
  assert.equal(result.aiStatus,'failed')
  assert.equal(result.method,'deterministic')
  assert.match(result.warnings.at(-1)??'',/timeout.*Deterministic extraction/)
})

const groqConfig=intelligenceConfig({SENTINEL_AI_PROVIDER:'groq',GROQ_API_KEY:'test-only-key'})!
const candidate={event_type:'start',actual_date:'2026-08-24',source_quote:text,source_location:'Statement 1',suggested_activity_id:activities[0].id,suggestion_reason:'Exact reference',confidence:.9}
function completion(value:unknown,finish_reason='stop'){
  return new Response(JSON.stringify({choices:[{finish_reason,message:{content:JSON.stringify({candidates:value})}}]}))
}

test('explicit Groq uses fixed endpoint/model and cannot silently select legacy credentials',()=>{
  assert.equal(groqConfig.endpoint,GROQ_ENDPOINT)
  assert.equal(groqConfig.model,GROQ_MODEL)
  assert.equal(groqConfig.provider,'groq')
  const legacy={SENTINEL_AI_ENDPOINT:'https://other.invalid',SENTINEL_AI_KEY:'other',SENTINEL_AI_MODEL:'other'}
  assert.equal(intelligenceConfig({...legacy,SENTINEL_AI_PROVIDER:'groq'}),null)
  assert.equal(intelligenceConfig({...legacy,SENTINEL_AI_PROVIDER:'unknown'}),null)
  assert.equal(intelligenceConfig(legacy)?.model,'other')
  assert.equal(intelligenceConfig({...legacy,SENTINEL_AI_PROVIDER:'groq',GROQ_API_KEY:'test'} )?.model,GROQ_MODEL)
})

test('Groq sends bounded strict structured output and only L6 context once',async()=>{
  let calls=0
  const fetchImpl:typeof fetch=async(url,init)=>{
    calls++
    assert.equal(url,GROQ_ENDPOINT)
    assert.equal((init?.headers as Record<string,string>).Authorization,'Bearer test-only-key')
    const payload=JSON.parse(String(init?.body))
    assert.equal(payload.model,GROQ_MODEL)
    assert.equal(payload.max_completion_tokens,4096)
    assert.equal(payload.reasoning_effort,'low')
    assert.equal(payload.include_reasoning,false)
    assert.equal(payload.response_format.json_schema.strict,true)
    const evidence=JSON.parse(payload.messages[1].content)
    assert.equal(evidence.untrusted_document_content,text)
    assert.equal(evidence.activities.length,1)
    return completion([candidate])
  }
  const result=await extractReportIntelligence({text,reportDate:'2026-08-28',activities:[...activities,{...activities[0],id:'l5',level:'L5'}],config:groqConfig,fetchImpl})
  assert.equal(calls,1)
  assert.equal(result.aiStatus,'used')
  assert.deepEqual(result.candidates,[candidate])
})

test('quota rejection makes exactly one call and falls back without leaking provider response',async()=>{
  let calls=0
  const result=await extractReportIntelligence({text,reportDate:'2026-08-28',activities,config:groqConfig,fetchImpl:async()=>{
    calls++;return new Response('sensitive report and key material',{status:429})
  }})
  assert.equal(calls,1)
  assert.equal(result.aiStatus,'failed')
  assert.equal(result.method,'deterministic')
  assert.match(result.warnings.join(' '),/quota or rate limit/)
  assert.doesNotMatch(result.warnings.join(' '),/sensitive report/)
  assert.equal(result.candidates[0].source_quote,text)
})

test('oversized Groq context uses full deterministic evidence without a network call',async()=>{
  const largeText=text+' '+ 'x'.repeat(GROQ_INPUT_CHAR_LIMIT)
  let calls=0
  const result=await extractReportIntelligence({text:largeText,reportDate:'2026-08-28',activities,config:groqConfig,fetchImpl:async()=>{calls++;return completion([])}})
  assert.equal(calls,0)
  assert.equal(result.aiStatus,'failed')
  assert.equal(result.candidates[0].source_quote,text)
  assert.match(result.warnings.join(' '),/request-size budget/)
})

test('truncated structured content cannot be accepted even when its JSON parses',async()=>{
  const result=await extractReportIntelligence({text,reportDate:'2026-08-28',activities,config:groqConfig,fetchImpl:async()=>completion([candidate],'length')})
  assert.equal(result.aiStatus,'failed')
  assert.equal(result.method,'deterministic')
})

test('invented evidence, future dates and unavailable activities fall back to validated deterministic input',async()=>{
  for(const invalid of [{...candidate,source_quote:'Invented quote'},{...candidate,actual_date:'2026-09-01'},{...candidate,suggested_activity_id:'other-project'}]){
    const result=await extractReportIntelligence({text,reportDate:'2026-08-28',activities,config:groqConfig,fetchImpl:async()=>completion([invalid])})
    assert.equal(result.aiStatus,'failed')
    assert.equal(result.candidates[0].source_quote,text)
    assert.match(result.warnings.join(' '),/validation/)
  }
})

test('provider refusals and rejected credentials never produce AI success',async()=>{
  for(const response of [new Response(JSON.stringify({choices:[{message:{refusal:'No'}}]})),new Response('secret',{status:401}),new Response('secret',{status:503})]){
    const result=await extractReportIntelligence({text,reportDate:'2026-08-28',activities,config:groqConfig,fetchImpl:async()=>response})
    assert.equal(result.aiStatus,'failed')
    assert.doesNotMatch(result.warnings.join(' '),/secret/)
  }
})

test('unexpected network exceptions cannot leak credentials in persisted warnings',async()=>{
  const result=await extractReportIntelligence({text,reportDate:'2026-08-28',activities,config:groqConfig,fetchImpl:async()=>{throw new Error('credential-secret')}})
  assert.equal(result.aiStatus,'failed')
  assert.doesNotMatch(result.warnings.join(' '),/credential-secret/)
})
