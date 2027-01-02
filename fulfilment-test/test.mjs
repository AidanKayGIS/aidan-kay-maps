import worker from './worker.mjs'
import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
const env={STRIPE_KEY:'sk_test_mock',ZELA_KEY:'zp_test_mock',SIGNING_SECRET:'whsec_mock',ADMIN_TOKEN:'mock',
  ARTWORK:JSON.stringify({'isle-of-skye_a2':'file_skye','orkney_a1':'file_orkney'})}
const calls=[]
globalThis.fetch=async(url,options)=>{
  calls.push({url,...options})
  if(url.startsWith('https://api.stripe.com/'))return Response.json({livemode:false,url:'https://example.org'})
  return Response.json({external_id:JSON.parse(options.body).external_id,status:'processing'})
}
async function post(path,data,config=env,secret=env.SIGNING_SECRET){
  const body=JSON.stringify(data), t=Math.floor(Date.now()/1000)
  const sig=createHmac('sha256',secret).update(t+'.'+body).digest('hex')
  return (await worker.fetch(new Request('https://example.org/'+path,{method:'POST',body,
    headers:{authorization:'Bearer mock','stripe-signature':'t='+t+',v1='+sig}}),config)).status
}
for(const [map,size,total] of [['isle-of-skye','a2',3499],['orkney','a1',4999]]){
  assert.equal(await post('checkout',{map,size}),200)
  const form=calls.at(-1).body
  const metadata=Object.fromEntries(['studio','sku','file'].map(k=>[k,form.get('metadata['+k+']')]))
  const s={metadata,id:'cs_test_'+size,livemode:false,payment_status:'paid',mode:'payment',currency:'gbp',amount_total:total,
    collected_information:{shipping_details:{name:'Test',address:{country:'GB',line1:'1 Test Road',city:'Test',postal_code:'AA1 1AA'}}}}
  const event={type:'checkout.session.completed',livemode:false,data:{object:s}}
  for(let i=0;i<2;i++){
    assert.equal(await post('stripe',event),204)
    const c=calls.at(-1)
    assert.equal(c.headers['Idempotency-Key'],s.id)
    assert.deepEqual(JSON.parse(c.body).items,[{size,quantity:1,paper:'satin-270',file_id:size==='a2'?'file_skye':'file_orkney'}])
  }
  const count=calls.length
  assert.equal(await post('stripe',event,env,'bad'),400)
  assert.equal(await post('stripe',event,{...env,ZELA_KEY:'zp_live_mock'}),503)
  assert.equal(await post('stripe',{...event,livemode:true}),204)
  s.payment_status='unpaid'
  assert.equal(await post('stripe',event),204)
  s.payment_status='paid'
  s.amount_total++
  assert.equal(await post('stripe',event),422)
  s.amount_total--
  s.collected_information.shipping_details.address.country='US'
  assert.equal(await post('stripe',event),422)
  assert.equal(await post('checkout',{map:'unknown',size}),422)
  assert.equal(calls.length,count)
}
console.log('Mock Stripe and Zela tests passed')
