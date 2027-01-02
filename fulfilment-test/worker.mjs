// Private staging Worker. No live credentials, previews or public checkout links.
const maps = ['isle-of-skye','isle-of-arran','lewis-and-harris','orkney','isle-of-islay','shetland']
const prices = {a2:3499,a1:4999}
const result = status => new Response(null,{status})
const bytes = s => new TextEncoder().encode(s)

async function verified(req, body, secret) {
  const fields = (req.headers.get('stripe-signature') || '').split(',').map(s=>s.trim())
  const timestamp = fields.find(s=>s.startsWith('t='))?.slice(2)
  if (!/^\d+$/.test(timestamp) || Math.abs(Date.now()/1000-Number(timestamp))>300) return false
  const key = await crypto.subtle.importKey('raw',bytes(secret),{name:'HMAC',hash:'SHA-256'},false,['verify'])
  for (const field of fields.filter(s=>/^v1=[a-f0-9]{64}$/.test(s))) {
    const sig = Uint8Array.from(field.slice(3).match(/../g),h=>parseInt(h,16))
    if (await crypto.subtle.verify('HMAC',key,sig,bytes(timestamp+'.'+body))) return true
  }
  return false
}

export default {
  async fetch(req,env) {
    if (req.method!=='POST') return result(405)
    if (!env.STRIPE_KEY?.startsWith('sk_test_') || !env.ZELA_KEY?.startsWith('zp_test_') ||
        !env.SIGNING_SECRET?.startsWith('whsec_') || !env.ADMIN_TOKEN || !env.ARTWORK) return result(503)
    try {
      const path = new URL(req.url).pathname
      const catalog = JSON.parse(env.ARTWORK)
      if (path==='/checkout') {
        if (req.headers.get('authorization')!=='Bearer '+env.ADMIN_TOKEN) return result(403)
        const {map,size} = await req.json()
        const sku = map+'_'+size
        const file = catalog[sku]
        if (!maps.includes(map) || !['a1','a2'].includes(size) || !/^file_[\w-]+$/.test(file)) return result(422)
        const form = new URLSearchParams({
          mode:'payment',success_url:'https://themapdrawer.com/',cancel_url:'https://themapdrawer.com/',
          'shipping_address_collection[allowed_countries][0]':'GB',
          'metadata[studio]':'map-drawer-test-v1','metadata[sku]':sku,'metadata[file]':file,
          'line_items[0][quantity]':'1','line_items[0][price_data][currency]':'gbp',
          'line_items[0][price_data][unit_amount]':String(prices[size]),
          'line_items[0][price_data][product_data][name]':map+' '+size.toUpperCase()+' unframed satin',
          'shipping_options[0][shipping_rate_data][type]':'fixed_amount',
          'shipping_options[0][shipping_rate_data][fixed_amount][currency]':'gbp',
          'shipping_options[0][shipping_rate_data][fixed_amount][amount]':'500',
          'shipping_options[0][shipping_rate_data][display_name]':'UK tracked'
        })
        const res = await fetch('https://api.stripe.com/v1/checkout/sessions',{
          method:'POST',headers:{Authorization:'Bearer '+env.STRIPE_KEY},body:form})
        if (!res.ok) return result(502)
        const session = await res.json()
        if (session.livemode!==false || !session.url) return result(502)
        return Response.json({url:session.url},{headers:{'Cache-Control':'no-store'}})
      }
      if (path!=='/stripe') return result(404)
      const body = await req.text()
      if (!await verified(req,body,env.SIGNING_SECRET)) return result(400)
      const event = JSON.parse(body)
      if (event.livemode!==false || !['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type)) return result(204)
      const s = event.data.object
      if (s.metadata?.studio!=='map-drawer-test-v1' || s.payment_status!=='paid') return result(204)
      const {sku,file} = s.metadata
      const [map,size] = sku.split('_')
      const shipping = s.collected_information?.shipping_details ?? s.shipping_details
      const a = shipping?.address
      if (s.livemode!==false || !/^cs_test_\w+$/.test(s.id) || s.mode!=='payment' ||
          sku!==map+'_'+size || !maps.includes(map) || !['a1','a2'].includes(size) ||
          !/^file_[\w-]+$/.test(file) || catalog[sku]!==file ||
          s.currency!=='gbp' || s.amount_total!==prices[size]+500 ||
          a?.country!=='GB' || !shipping.name || !a.line1 || !a.city || !a.postal_code) return result(422)
      const order = {external_id:s.id,confirm:true,
        recipient:{name:shipping.name,address1:a.line1,address2:a.line2||undefined,
          city:a.city,region:a.state||undefined,postcode:a.postal_code,country:'GB'},
        items:[{size,quantity:1,paper:'satin-270',file_id:file}]}
      const res = await fetch('https://zelaprint.com/api/v1/orders',{method:'POST',
        headers:{Authorization:'Bearer '+env.ZELA_KEY,'Content-Type':'application/json','Idempotency-Key':s.id},
        body:JSON.stringify(order)})
      if (!res.ok) return result(502)
      const z = await res.json()
      if (z.external_id!==s.id || !['processing','accepted','printing','shipped'].includes(z.status)) return result(502)
      return result(204)
    } catch { return result(500) }
  }
}
