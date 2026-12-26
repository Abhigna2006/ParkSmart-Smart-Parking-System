const $=id=>document.getElementById(id),H=36e5,fmt=n=>new Date(n).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}),clock=()=>Math.ceil(Date.now()/9e5)*9e5
const iso=n=>new Date(n-new Date(n).getTimezoneOffset()*60000).toISOString().slice(0,16)
let level=0,selected,passes=JSON.parse(localStorage.parkV1||'[]')
const spots=Array.from({length:120},(_,id)=>{
 let n=id%40,i=n%10,f=Math.floor(id/40),type=i===0?'Accessible':i>=8?'EV charging':'Standard'
 return {id,f,name:'ABCD'[Math.floor(n/10)]+String(i+1).padStart(2,'0'),type,rate:50-f*10+(i>=8?30:0),dist:6+i*4+Math.floor(n/10)*9+f*5}
})
$('start').value=iso(clock());$('start').min=iso(clock()-9e5)
$('hours').innerHTML=Array.from({length:12},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+' hr</option>').join('');$('hours').value=2
const begin=()=>new Date($('start').value).getTime(),end=()=>begin()+H*+$('hours').value
function free(s,a=begin(),b=end()){
 if(passes.some(p=>!p.cancel&&p.id===s.id&&p.a<b&&a<p.b))return false
 for(let h=Math.floor(a/H);h<Math.ceil(b/H);h++)if(((s.id*37+Math.floor(h/4)*11)%101)<27)return false
 return true
}
const eligible=s=>($('kind').value==='Any'||s.type===$('kind').value)&&free(s)
function ranked(){let k=$('sortBy').selectedIndex?'rate':'dist';return spots.filter(s=>eligible(s)&&(s.type!=='Accessible'||$('kind').selectedIndex===3)).sort((a,b)=>a[k]-b[k]||a.dist-b.dist)}
function best(){let s=ranked()[0];if(!s)return alert('No matches. Try another time or space type.');choose(s.id)}
function choose(id){selected=spots[id];level=selected.f;render()}
const car=i=>`<svg viewBox="0 0 42 76" aria-label="Occupied"><rect x="3" y="2" width="36" height="72" rx="12" fill="${['#738789','#445961','#98a5aa'][i%3]}"/><path fill="#273e46" d="M7 14Q21 9 35 14L31 26H11ZM10 51H32L35 61Q21 65 7 61ZM6 20L9 29V48L6 54ZM36 20L33 29V48L36 54Z"/><path stroke="white" stroke-width="3" d="M9 7h6m12 0h6"/><path stroke="#ee9284" stroke-width="3" d="M8 68h7m12 0h7"/></svg>`
const line=(a,b)=>`<div class=line>${a}<b>${b}</b></div>`
function render(){
 const all=spots.filter(s=>s.f===level),n=all.filter(eligible).length
 if(!selected||selected.f!==level||!eligible(selected))selected=ranked().find(s=>s.f===level)
 $('levels').innerHTML=[0,1,2].map(f=>`<button class="${level===f?'on':''}" onclick="level=${f};render()">L${f+1}</button>`).join(' ')
 $('map').innerHTML=[0,1,2,3].map(r=>'<div class=bays>'+all.slice(r*10,r*10+10).map(s=>`<button aria-label="${s.name} ${s.type}" title="${s.type} • ₹${s.rate}/hr" class="bay ${s===selected?'on':''}" ${eligible(s)?'':'disabled'} onclick="choose(${s.id})">${free(s)?(s.type==='Accessible'?'♿<br>':s.type==='Standard'?'':'⚡<br>')+s.name:car(s.id)}</button>`).join('')+'</div>'+[ '<div class=road>↑ LIFT <span>→ &nbsp; → &nbsp; →</span> RAMP ↗</div>','<div class=divider></div>','<div class=road>→ ENTRY <span>→ &nbsp; → &nbsp; →</span> EXIT →</div>',''][r]).join('')
 $('summary').innerHTML=`<b>${n} matching spaces on L${level+1}</b> ${spots.filter(eligible).length} across 3 levels`
 let s=selected
 $('details').innerHTML='<h2>Your reservation</h2>'+(!s?'<p>Choose another level, time or space type.</p>':`<div class=ticket>LEVEL ${level+1} &nbsp; / &nbsp; ${s.type}<strong>${s.name}</strong>${s.dist} m to lift</div>`+line('Arrival',fmt(begin()))+line('Exit',fmt(end()))+line('Rate','₹'+s.rate+'/hr')+line('Total','₹'+s.rate*$('hours').value)+'<button class=pay onclick="reserve()">Reserve space →</button><p>Free cancellation before arrival.</p>')
}
function reserve(){
 if(!begin()||begin()<Date.now()-60000)return alert('Choose a future arrival.')
 $('checkout').innerHTML='<h2>Confirm L'+(level+1)+' · '+selected.name+'</h2><p>Demo payment only. No money will be charged.</p><label>Payment method<select id=method><option>UPI</option><option>Card</option><option>Pay at exit</option></select></label><button class=pay onclick="book()">Confirm ₹'+selected.rate*$('hours').value+'</button><button onclick="document.querySelector(\'dialog\').close()">Back</button>'
 $('checkout').showModal()
}
function save(){localStorage.parkV1=JSON.stringify(passes);view(1)}
function book(){
 $('checkout').close();passes=JSON.parse(localStorage.parkV1||'[]')
 if(!free(selected)||begin()<Date.now()-60000){render();return alert('Space or time unavailable. Select again.')}
 passes.unshift({...selected,a:begin(),b:end(),cost:selected.rate*$('hours').value,method:$('method').value,ref:crypto.randomUUID().slice(0,8).toUpperCase()});save()
}
function change(i,extend){
 let p=passes[i]
 if(extend){if(p.b<=Date.now()||!free(spots[p.id],p.b,p.b+H))return alert('Extension unavailable.');if(!confirm('Extend by one hour for ₹'+p.rate+'?'))return;p.b+=H;p.cost+=p.rate}
 else if(p.a>Date.now()&&confirm('Cancel this reservation?'))p.cancel=true
 save()
}
function view(tab){
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('on',tab===i))
 $('find').hidden=!!tab;$('other').hidden=!tab
 if(!tab)return render()
 let paid=passes.filter(p=>!p.cancel)
 $('other').innerHTML=tab===1?'<h1>My passes</h1>'+(passes.map((p,i)=>`<article><h2>L${p.f+1} · ${p.name} — ${p.cancel?'Cancelled':p.b<=Date.now()?'Expired':p.a>Date.now()?'Upcoming':'Active'}</h2><p>${fmt(p.a)} → ${fmt(p.b)} · ${p.type}</p>${line('Pass '+p.ref,p.method+' · ₹'+p.cost)}${!p.cancel&&p.b>Date.now()?`<button onclick="change(${i},true)">Extend 1 hr</button> ${p.a>Date.now()?`<button onclick="change(${i},false)">Cancel pass</button>`:''}`:''}</article>`).join('')||'<article>No reservations yet. <button onclick="view(0)">Find parking</button></article>'):'<h1>Garage insights</h1><article>'+line('Reservations',paid.length)+line('Booked value','₹'+paid.reduce((v,p)=>v+p.cost,0))+'<h2>Occupancy by level</h2><p>Spaces reserved during '+fmt(begin())+' – '+fmt(end())+'</p>'+[0,1,2].map(f=>{let n=spots.filter(s=>s.f===f&&!free(s)).length;return line('Level '+(f+1),n+' / 40 occupied')+'<meter max=40 value='+n+'></meter>'}).join('')+'</article>'
}
document.querySelector('.filters').onchange=()=>{if(!begin())$('start').value=iso(clock());selected=null;render()}
window.onstorage=()=>{passes=JSON.parse(localStorage.parkV1||'[]');view(0)}
view(0)
