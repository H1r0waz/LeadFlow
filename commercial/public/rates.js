const rateInput = document.querySelector('#rate')
const rateNote = document.querySelector('#rate-note')
let manual = false
rateInput?.addEventListener('input', () => {
  manual = true
  rateNote.textContent = 'Cambio manual'
})

function showRate(quote, cached) {
  if (manual) return
  const date = new Date(quote.fechaActualizacion)
  const rate = quote.venta
  if (quote.casa !== 'oficial' || quote.moneda !== 'USD' || !Number.isFinite(rate) || rate <= 0 ||
      !Number.isFinite(date.getTime()) || date > new Date(Date.now()+300000)) return
  function localize(element, text) {
    element.dataset.es = text('es-AR')
    element.dataset.en = text('en-US')
    element.textContent = document.documentElement.lang === 'en' ? element.dataset.en : element.dataset.es
  }
  rateNote.dataset.rate = String(rate)
  localize(rateNote, locale => {
    const label = locale === 'en-US' ? 'Official selling rate' : 'Dólar oficial vendedor'
    const backup = cached ? (locale === 'en-US' ? ' · saved rate' : ' · referencia guardada') : ''
    return label+' · ARS '+rate.toLocaleString(locale)+' / USD · DolarAPI · '+date.toLocaleDateString(locale,{timeZone:'America/Argentina/Buenos_Aires'})+backup
  })
  if (rateInput) {
    rateInput.value = rate
    preview()
    return true
  }
  for (const item of document.querySelectorAll('[data-usd]')) {
    const usd = Number(item.dataset.usd)
    localize(item, locale => {
      const amount = '≈ ARS '+(usd*rate).toLocaleString(locale,{maximumFractionDigits:2})
      if (item.tagName === 'SPAN') return amount
      const support = locale === 'en-US' ? 'Optional support from USD '+usd+'/mo' : 'Soporte opcional desde USD '+usd+'/mes'
      return support+' ('+amount+')'
    })
  }
  return true
}

async function updateRate() {
  try {
    const response = await fetch('https://dolarapi.com/v1/dolares/oficial', {signal:AbortSignal.timeout(7000),cache:'no-store'})
    if (!response.ok) return
    const quote = await response.json()
    if (showRate(quote,false)) localStorage.setItem('officialUSD',JSON.stringify(quote))
  } catch {
    // Keep the dated reference visible when offline.
  }
}
try {
  const saved = localStorage.getItem('officialUSD')
  if (saved) showRate(JSON.parse(saved),true)
} catch {}
updateRate()
if (!rateInput) setInterval(updateRate, 30*60*1000)
