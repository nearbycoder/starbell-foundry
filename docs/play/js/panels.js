import {K,parts,branches} from './machine.js'
import {keys,download,inspect,serialize,catchUp} from './storage.js'
import {mark} from '../../marks.js'
import {city,driveNames,drives,layouts,rigs,seals,branchIcons,endings,remixes,stopwatch} from './city.js'
import {lines} from './lines.js'
import {quotation,medallion} from './workbench.js'
import {focusables} from './input.js'
import {$,set,number,abbr,needs,roman,recommended,inConcert} from './hud.js'

const key=(label,code)=>'<kbd>'+label+'</kbd>'
const attr=obj=>Object.entries(obj).map(([k,v])=>' data-'+k+'="'+v+'"').join('')
const btn=(name,label,cls='',data={},icon='')=>'<button class="btn '+cls+'" data-do="'+name+'"'+attr(data)+'>'+(icon?mark(icon,19):'')+label+'</button>'
const label=(over,title,body='')=>'<div class="heading"><span class="eyebrow ruled">'+over+'</span><h2 id="panelTitle">'+title+'</h2>'+(body?'<p>'+body+'</p>':'')+'</div>'
const costs=n=>mark('ingot',19)+' '+number(n)
const speaker=(who,words)=>'<div class="speaking"><span class="portrait '+(who==='Orrin'?'orrin':'')+'"></span><div><b class="eyebrow">'+who+'</b><p>'+words+'</p></div></div>'
const timeText=seconds=>seconds<60?Math.floor(seconds)+'s':seconds<3600?Math.floor(seconds/60)+'m '+Math.floor(seconds%60)+'s':Math.floor(seconds/3600)+'h '+Math.floor(seconds%3600/60)+'m'

export class Panels{
  constructor(g){
    this.g=g
    this.dialog=$('panel')
    this.body=$('inside')
    this.stack=[]
    this.planning=false
    this.pane=''
    this.lastRefresh=0
    this.page=0
    this.token=0
    this.lastFocus=null
  }
  bind(){
    this.dialog.addEventListener('cancel',e=>{e.preventDefault();this.back()})
    document.addEventListener('click',e=>{
      const b=e.target.closest('[data-do]')
      if(b&&!b.disabled){
        if(!this.g.opened){
          if(e.detail)b.blur()
          this.g.command(b.dataset.do)
        }else this.click(b.dataset.do,b.dataset,b)
      }
    })
    this.body.addEventListener('input',e=>this.adjust(e.target))
    this.body.addEventListener('change',e=>{if(e.target.id==='loadfile')this.load(e.target.files?.[0])})
    this.dialog.addEventListener('click',e=>{
      if(e.target!==this.dialog)return
      const r=this.dialog.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)this.back()
    })
  }
  get m(){return this.g.m}
  get s(){return this.m.s}
  show(name,content,opts={}){
    const g=this.g
    this.token++
    this.planning=name==='shop'||name==='rig'||name==='confirm-rig'||name==='directory'
    if(!g.opened){
      this.lastFocus=document.activeElement
      g.controls?.clear()
    }
    g.opened=name
    this.backTo=opts.back
    this.allowClose=opts.close!==false
    if(this.s.mode===2&&name==='saves')this.backTo=()=>this.tables()
    this.dialog.className=name+(opts.big?' broad':'')+(opts.classes?' '+opts.classes:'')
    $('close').hidden=!this.allowClose
    this.body.innerHTML=content+'<div class="notice" id="modalNotice" role="status" hidden></div>'
    if(!this.dialog.open)this.dialog.showModal()
    this.body.scrollTop=0
    this.dialog.scrollTop=0
    const focus=this.body.querySelector(opts.focus||'[data-first]')||focusables(this.body)[0]||$('close')
    focus.focus({preventScroll:true})
    if(g.controls?.kind==='keyboard'||g.controls?.kind==='gamepad'){
      focus.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
    }
    g.needsUI=true
  }
  close(){
    this.token++
    this.planning=false
    this.g.opened=''
    this.backTo=null
    this.dialog.close()
    this.g.previous=performance.now()
    this.g.needsUI=true
    this.g.controls?.clear()
    $('game').focus({preventScroll:true})
    this.g.save()
  }
  back(){
    if(this.backTo){this.backTo();return}
    if(this.allowClose)this.close()
  }
  flash(message){
    const el=$('modalNotice')
    if(!el)return
    el.textContent=message;el.hidden=false
    clearTimeout(this.flashTimeout)
    this.flashTimeout=setTimeout(()=>el.hidden=true,2100)
  }
  frame(t){
    if(this.g.opened==='shop'&&!this.g.options.reduce&&t-this.lastDemo>42){
      this.lastDemo=t
      medallion($('inset'),this.g.view.bits,this.pick,(t-this.demoStart)/1000)
    }
    if(t-this.lastRefresh<160)return
    this.lastRefresh=t
    if(this.g.opened==='shop')this.shopLive()
  }
  pause(lost=false){
    this.show('pause',label(lost?'Play suspended':'The bellmaker’s desk','Shift paused',lost?'Your stars are safe. Resume when you’re ready.':'')+
      '<div class="stack">'+btn('resume','Resume','gold',{},'play')+
      '<div class="two">'+btn('shop','Workshop','',{},'tool')+btn('rig','Rig table','',{},'gear')+
      btn('help','How to play','',{},'help')+btn('settings','Settings','',{},'sound')+
      btn('log','Shift log','',{},'book')+btn('saves','Saves & reset','',{},'download')+'</div>'+
      (this.s.mode===3?btn('tables','Free forge','',{},'star'):'')+
      '</div><div class="small-links"><button data-do="credits">Credits</button><a href="../">Game home</a></div>'+
      '<p class="quiet centered">'+(this.g.vault.ok?'Saves on this device.':'Storage is unavailable. Export your progress.')+'</p>')
  }
  resume(recap,recovered=false){
    const s=this.s,away=recap&&recap.elapsed>=20
    const table=inConcert(s)?'The night shift':city[s.district].name
    let text=recovered?'We recovered the previous good save. ':''
    text+=s.mode===2?'The morning shift is here.':s.active?'We held your stars in place.':'The next star is in the trough.'
    let details=''
    if(away){
      details='<section class="recap"><h3>While you were away</h3><p>'+timeText(recap.elapsed)+' away · '+timeText(recap.credited)+' credited</p><strong>+'+number(recap.ingots)+' ingots</strong><p>'+number(recap.strikes)+' strokes · '+(recap.ore>=0?'+':'')+number(recap.ore)+' ore</p><p class="quiet">The workshop runs at 25% speed for up to '+(this.m.stat(11)/3600)+' hours. Only installed machines run. No stars drain.</p></section>'
    }
    this.show('resume',label('Welcome back',table,text)+details+
      '<div class="stack">'+btn('resume',s.mode===2?'See the ending':'Resume shift','gold',{},'play')+btn('saves','Saves & reset')+'</div>',
      {close:false,back:()=>this.play()})
  }
  play(){
    if(this.s.mode===2)this.ending(0)
    else{this.close();this.g.start()}
  }
  click(cmd,data,b){
    const g=this.g,m=this.m,s=this.s
    const x=Number(data.x),y=Number(data.y)
    if(cmd!=='close'&&cmd!=='resume')g.audio.sample('tap',.29,1.16)
    switch(cmd){
      case 'close':this.back();return
      case 'resume':this.play();return
      case 'pause':this.pause();return
      case 'help':this.help();return
      case 'log':this.log();return
      case 'shop':this.shop(Number.isFinite(x)?x:undefined);return
      case 'rig':this.rig();return
      case 'tables':this.tables();return
      case 'credits':this.credits();return
      case 'saves':this.saves();return
      case 'settings':this.settings();return
    }
    this.action(cmd,x,y,b)
  }
  directory(){
    const {m,s}=this
    const list=branches.slice(0,8).map(([name,goal],i)=>{
      const installed=s.parts.slice(i*12,i*12+12).filter(Boolean).length
      return '<button class="shelfName" data-do="branch" data-x="'+i+'">'+mark(branchIcons[i],26)+
        '<span><b>'+name+'</b><small>'+goal+'</small></span><span>'+(m.part(i,7)?'★ ':'')+installed+'/12</span></button>'
    }).join('')
    this.show('directory',label('Workshop','All eight branches',
      'The first four fittings in each branch are open to everyone. A star marks a specialist branch.')+
      '<div data-pick-list class="shelfIndex">'+list+'</div>'+btn('branch','Workshop picks','full',{x:-1}),
      {back:()=>this.shop(this.pick,this.branch,'[data-do=directory]'),focus:'[data-x="'+Math.max(0,this.branch)+'"]'})
  }
  shop(id,branch,focus){
    const {s,m}=this
    const pick=recommended(m)
    const toBranch=id=>id>=96?id-96:Math.floor(id/12)
    const first=id===undefined
    if(branch===undefined)branch=first?-1:toBranch(id)
    let ids=[]
    if(branch===-1){
      if(pick<104)ids.push(pick)
      for(let i=0;i<8;i++){
        const options=parts.filter(p=>toBranch(p.id)===i&&[0,4].includes(m.part(p.id,1)))
          .sort((a,b)=>m.part(a.id)-m.part(b.id))
        if(options.length&&!ids.includes(options[0].id))ids.push(options[0].id)
      }
      if(!s.parts[0])ids.push(K.WINDER,K.PAWLS,1,K.PRIMER,24,48,60)
      if(!ids.length)ids=[0,12,24,36,48,60,72,84]
    }else ids=[...Array.from({length:12},(_,i)=>branch*12+i),96+branch]
    if(id===undefined||!ids.includes(id))id=ids.find(i=>[0,4].includes(m.part(i,1)))??ids.find(i=>m.part(i,1)!==1)??ids[0]
    this.pick=id
    this.branch=branch
    const i=toBranch(id),item=parts[id],installed=m.part(id,1)===1
    const rank=s.parts[id],max=m.part(id,4),next=m.part(id,2),lock=m.part(id,3)
    const more=m.stat(23)===8?'Every branch open':m.stat(22)+' / '+m.stat(23)+' benches used'
    const tabs=[-1,0,1,2,3,4,5,6,7].map(n=>{
      const amount=s.parts.slice(n*12,n*12+12).filter(Boolean).length
      return `<button class="${n===i?'paired':''}" data-do="branch" data-x="${n}" aria-pressed="${n===branch}">${mark(branchIcons[n<0?8:n],21)}
        <span>${n<0?'Picks':branches[n][0]}</span><small>${n<0?'':amount+'/12'}</small></button>`
    }).join('')
    const list=ids.map(n=>{
      const owned=m.part(n,1)===1
      return `<button class="partRow" data-do="part" data-x="${n}" aria-pressed="${n===id}">
      <span class="partName">${n>=96?'<small>Rank '+s.parts[n]+'/50</small>':branch===-1?'<small>'+branches[toBranch(n)][0]+'</small>':''}${parts[n].name}</span>
      <span class="partCost">${owned?mark('ok',20):(s.blueprint===n?mark('pin',15):'')+mark('ingot',17)+abbr(m.part(n))}</span></button>`
    }).join('')
    const tools=branch===-1?'First in line':branches[i][1]
    const sample=installed?'':quotation(m,id)
    const notes=[]
    if(!installed){
      for(const pre of [next,m.part(id,8)]){
        if(pre<104&&!s.parts[pre])notes.push('<button class="link" data-do="shop" data-x="'+pre+'">Requires '+parts[pre].name+' ›</button>')
      }
      if(lock>s.bells)notes.push('Requires '+lock+(lock===1?' bell':' bells'))
      if(this.isSpecial(id))notes.push(m.part(id,1)===5?'Refund a branch to free a bench.':'Reserves a specialist bench. Fully refundable.')
      else if(id===0)notes.push('Opens all eight branches. Spending never reduces your shift progress.')
      else if(!sample&&next!==104&&next!==0&&s.parts[next])notes.push('Builds on '+parts[next].name+'.')
    }else if([K.MAGNET,K.PRISM,K.RED_GATE].includes(id))notes.push('Change the socket under Rig table.')
    else if([K.WINDER,K.PAWLS].includes(id)&&!inConcert(s))notes.push('Turn clockwork on or off under Rig table.')
    if(inConcert(s)&&toBranch(id)===3)notes.push('Clockwork pauses during the concert.')
    const group=toBranch(id)
    const detail=`<article class="detail" aria-live="polite">
      <div class="engraving"><canvas width="196" height="196" id="inset" aria-hidden="true"></canvas></div>
      <span class="eyebrow">${branches[i][0]} · ${max>1?'Rank '+rank+' of '+max:installed?'Installed':'Fitting '+(id%12+1)+' of 12'}</span>
      <h3>${item.name}</h3><p>${item.description}</p>
      ${sample}<div class="requirements">${notes.join('<br>')}</div>
      <div class="purchase" id="purchase">
        ${installed?'<div class="installed">'+mark('ok',19)+' Fitted</div>':`<button class="btn gold" data-x="${id}" data-do="buy" id="buy">${max>1?'Train':'Fit'} · ${costs(m.part(id))}</button>
        <span id="shortage" class="quiet" hidden></span>
        ${max>1&&rank+1<max?'<button class="btn" data-do="five" id="five" data-x="'+id+'">Train ×'+Math.min(5,max-rank)+' · '+costs(m.part(id,6))+'</button>':''}
        ${s.bells>=2&&(s.blueprint===id||[0,4].includes(m.part(id,1)))?btn('pin',s.blueprint===id?'Cancel order':'Auto-fit once','',{x:id},'pin'):''}`}
      </div>
      ${(branch===-1)?btn('branch','All '+branches[group][0]+' parts','quietButton',{x:group}):''}
    </article>`
    const heading=`<header class="shopHead">
      <div><span class="eyebrow">${s.parts.slice(0,96).filter(Boolean).length} / 96 fittings</span><h2 id="panelTitle">Workshop</h2></div>
      <div class="till"><strong>${mark('ingot',22)}<span id="wallet">${number(s.ingots)}</span></strong>
      <span id="workOre">${number(s.ore)} ore</span></div>
    </header>`
    const live=s.parts[0]?`<div class="stamp" id="stamp"><span>${mark('tool',20)}</span><p id="stampText"></p><progress id="stroke" max="1" value="0" aria-label="Apprentice hammer"></progress></div>`:''
    const foot=`<div class="workFoot">
      <button class="link" data-do="refunds">${mark('reset',17)} ${more} · Refunds</button>
      <div>${btn('rig','Rig table','',{},'gear')+btn('resume','Play','gold',{},'play')}</div>
    </div>`
    const oldScroll=$('partsList')?.scrollTop||0
    const oldTab=$('branchList')?.scrollLeft||0
    this.show('shop',heading+live+
      `<div class="shelves"><div class="branchTools"><div data-pick-list id="branchList" class="branchList">${tabs}</div>
        <button class="shelfButton" data-do="directory" aria-description="List all eight branches">All 8 ${mark('down',16)}</button></div>
        <div class="pickList"><div class="eyebrow">${tools}</div><div data-pick-list id="partsList">${list}</div></div>${detail}</div>`+foot,
      {big:true,focus:focus||(m.part(id,1)===0?'#buy':'[data-do="part"][aria-pressed="true"]')})
    this.demoStart=this.lastDemo=performance.now()
    medallion($('inset'),this.g.view.bits,id,this.g.options.reduce?.46:0)
    this.shopLive()
    const row=$('partsList').querySelector('[aria-pressed=true]')
    const top=row.offsetTop
    const listEl=$('partsList')
    if(top>=oldScroll&&top+row.offsetHeight<=oldScroll+listEl.clientHeight)listEl.scrollTop=oldScroll
    else listEl.scrollTop=Math.max(0,top-listEl.clientHeight*.32)
    const bar=$('branchList'),tab=bar.querySelector('[aria-pressed=true]')
    bar.scrollLeft=oldTab
    if(tab.offsetLeft<oldTab||tab.offsetLeft+tab.offsetWidth>oldTab+bar.clientWidth)bar.scrollLeft=tab.offsetLeft-30
    if(this.body.scrollHeight>this.body.clientHeight+8&&focus&&focus.includes('branch'))bar.scrollIntoView({block:'nearest'})
  }
  shopLive(){
    const {s,m}=this
    set('wallet',number(s.ingots))
    set('workOre',number(s.ore)+' ore')
    if($('stroke')){
      const progress=s.hammer/m.stat(10)
      $('stroke').value=progress
      $('stamp').style.setProperty('--stroke',(-18+70*Math.pow(progress,5))+'deg')
      set('stampText',s.ore?'Hammer · +'+number(m.stat(14))+' every '+m.stat(10)+'s':'Hammer · Out of ore')
    }
    for(const el of this.body.querySelectorAll('.partRow')){
      const status=m.part(Number(el.dataset.x),1)
      el.classList.toggle('funded',status===0)
      el.classList.toggle('locked',status===2||status===3||status===5)
      el.classList.toggle('bought',status===1)
    }
    if(!$('buy'))return
    const id=this.pick,status=m.part(id,1)
    $('buy').disabled=status!==0
    if($('five'))$('five').disabled=status!==0||s.ingots<m.part(id,6)
    $('shortage').hidden=status!==4
    if(status===4)set('shortage',number(m.part(id)-s.ingots)+' more ingots')
  }
  isSpecial(id){
    return id<96&&id%12>=4&&!this.m.part(Math.floor(id/12),7)&&this.m.stat(23)<8
  }
  purchase(id,count=1,pin=false,confirmed=false){
    const {g,m,s}=this
    if(pin&&s.blueprint===id){
      g.act(K.ACT_PIN,104)
      this.shop(id,this.branch)
      this.flash('Order cancelled.')
      return
    }
    if(!confirmed&&this.isSpecial(id)){
      const branch=branches[Math.floor(id/12)]
      this.show('bench',label('Specialist fitting','Choose '+branch[0]+'?',branch[1]+'. This reserves one of your '+m.stat(23)+' benches when fitted. The first four parts on every branch stay open. Refund a branch between balls to change your mind.')+
        '<div class="stack">'+btn(pin?'confirmPin':'confirmBuy',pin?'Order '+parts[id].name:'Fit '+parts[id].name+' · '+costs(m.part(id)),'gold',{x:id})+
        btn('returnShop','Back to workshop')+'</div>',{back:()=>this.shop(id,this.branch)})
      return
    }
    let message
    count=Math.min(count,m.part(id,4)-s.parts[id])
    if(pin&&g.act(K.ACT_PIN,id))message='Ordered. Fits once during play, as soon as you can afford it.'
    else if(!pin&&g.act(K.ACT_BUY,id,count))message=parts[id].name+' fitted'+(count>1?' ×'+count:'')+'.'
    else {this.flash('That fitting isn’t available.');return}
    this.shop(id,this.branch)
    this.flash(message)
  }
  refunds(){
    const {m,s}=this
    const line=(b,title)=>`<button class="refundRow" data-do="refund" data-x="${b}"><span>${title}${m.part(b,7)?' · Bench':''}</span><b>${costs(m.part(b,5))}</b></button>`
    this.show('refunds',label('Specialists · '+m.stat(22)+' / '+m.stat(23),'Benches & refunds',
      'Try the first four parts of any branch. Go deeper in three branches at a time. After the final concert, every bench opens.')+
      '<p class="smallCopy">Reclaim the full price, including training. The shared Apprentice Hammer stays unless you refund all parts. Your bell progress is safe.</p>'+
      '<div class="refundList" data-pick-list>'+branches.slice(0,8).map((b,i)=>m.part(i,5)>0?line(i,b[0]):'').join('')+
      (m.part(8,5)>0?line(8,'All fittings'):'<p class="quiet">There are no fittings to refund yet.</p>')+
      '</div>'+btn('returnShop','Back to workshop','full'),{back:()=>this.shop(this.pick,this.branch)})
  }
  refund(b){
    const title=b===8?'every fitting':branches[b][0]
    const {m,s}=this
    if(inConcert(s)){this.flash('Finish the concert to change fittings.');return}
    this.show('refund',label('Full refund','Return '+title+'?',
      'Get '+number(m.part(b,5))+' ingots back. This cancels any workshop order.'+(s.active?' Your stars return to the trough. The unbanked pot and live chain will be lost.':''))+
      '<div class="stack">'+btn('refunds','Keep fittings')+btn('confirmRefund','Return for '+costs(m.part(b,5)),'gold',{x:b})+'</div>',{back:()=>this.refunds()})
  }

  rig(reset=true,focus=''){
    const {g,m,s}=this
    if(inConcert(s)){
      this.show('rig',label('The night shift','Concert tuning','The bells have lifted off their mounts. Finish the concert to rewire the cabinet.')+btn('resume','Back to the concert','gold full'))
      return
    }
    if(reset){
      this.draft=inspect(g.module,serialize(m)).machine
      this.draft.act(K.ACT_DOCK)
      this.socket=0
      this.rigTab=0
    }
    const preview=this.draft,t=preview.s,side=this.socket
    const active=t.drive!==s.drive||t.layout!==s.layout||t.rigs.some((a,i)=>a!==s.rigs[i])||t.auto!==s.auto
    const mechChange=t.drive!==s.drive||t.layout!==s.layout||t.rigs.some((a,i)=>a!==s.rigs[i])
    const names=['Sun','Moon','Star'],rigParts=[0,K.RED_GATE,K.MAGNET,K.PRISM]
    const radio=(cmd,list,selected,icon)=>`<div class="radios">${list.map((name,i)=>`<button data-do="${cmd}" data-x="${i}" aria-pressed="${selected===i}">${icon?mark(icon[i],18):''}${name}</button>`).join('')}</div>`
    const map=t.posts.slice(0,t.post_count).map((p,i)=>{
      let x=100*(p.x-28)/496,y=100*(p.y-55)/630
      if(i>2)return `<div class="mapPost" style="left:${x}%;top:${y}%">${mark(i<5?'star':'bell',17)}</div>`
      return `<button class="mapPost disk d${i} ${i===side&&!this.rigTab?'chosen':''}" style="left:${x}%;top:${y}%" data-do="socket" data-x="${i}" aria-label="${names[i]} bumper · ${rigs[t.rigs[i]]}">${t.rigs[i]?'<i>'+mark(['','furnace','orbit','split'][t.rigs[i]],17)+'</i>':''}</button>`
    }).join('')
    const mini=`<div class="diagram"><div class="rigMap">${map}<div class="mapMold">${mark('mold',27)}</div></div>
      <p>${layouts[t.layout]} · ${s.bells?driveNames[t.drive]:'Hand powered'}</p>
      ${s.parts[K.WINDER]?`<button class="auto" data-do="automatic" aria-pressed="${!!t.auto}">${mark('gear',18)}Clockwork ${t.auto?'on':'off'}<i class="slider"></i></button>`:btn('shop','Find Spring Winder','quietButton',{x:K.WINDER},'gear')}</div>`
    const bumpers=`<h3>Layout</h3>${radio('layout',layouts,t.layout)}
        <h3>Choose a bumper</h3>${radio('socket',names,this.socket)}
        <p class="quiet">Moving a fitted part swaps the two sockets.</p><div class="attachments">${rigs.map((str,i)=>{
          const lock=i&&!s.parts[rigParts[i]]
          return `<button data-do="${lock?'shop':'rigItem'}" data-x="${lock?rigParts[i]:i}" aria-pressed="${!lock&&t.rigs[side]===i}">
            ${mark(lock?'lock':['star','furnace','orbit','split'][i],19)}<span>${str}${lock?'<small>See '+parts[rigParts[i]].name+' ›</small>':''}</span></button>`
        }).join('')}</div>
        <p class="smallCopy">${t.rigs[side]?parts[rigParts[t.rigs[side]]].description:'Bare bronze pays for strikes and builds split charge.'}</p>`
    const drive=`<h3>Choose a drive</h3><p class="quiet">${s.bells?'Change freely between balls. Switching gears resets your streak.':'Cast your first bell to power these gears.'}</p>
      <div class="gearGrid">${driveNames.map((d,i)=>`<button data-do="drive" data-x="${i}" aria-pressed="${s.bells&&t.drive===i?'true':'false'}">${mark(['mold','furnace','gear','orbit'][i],21)}<span>${d}</span></button>`).join('')}</div>
      <p class="driveDesc">${drives[s.bells?t.drive:this.previewDrive||0]}</p>`
    const options=radio('rigTab',['Bumpers','Drive'],this.rigTab,['split','gear'])
    this.show('rig',label('Between balls','Rig the table')+
      `<div class="rigEdit">${mini}<div class="rigControls">${options}${this.rigTab?drive:bumpers}</div></div>
        <div class="rigButtons">${btn('shop','Workshop','',{},'tool')}
        ${active?btn('applyRig',s.active&&mechChange?'Dock & apply':'Apply changes','gold',{x:mechChange?1:0},'ok'):btn('resume','Back to play','gold',{},'play')}</div>`,
      {big:true,focus:focus||'[data-do="rigTab"][aria-pressed="true"]'})
    const el=document.activeElement
    if(focus&&this.body.scrollHeight>this.body.clientHeight+5)el.scrollIntoView({block:'nearest'})
  }
  commitRig(mech){
    const {s,g}=this
    if(mech&&s.active&&!g.act(K.ACT_DOCK))return
    const t=this.draft.s
    if(t.auto!==s.auto)g.act(K.ACT_AUTOMATIC,t.auto)
    if(t.drive!==s.drive)g.act(K.ACT_DRIVE,t.drive)
    if(t.layout!==s.layout)g.act(K.ACT_LAYOUT,t.layout)
    if(t.rigs.some((r,i)=>r!==s.rigs[i])){
      for(let i=0;i<3;i++)g.act(K.ACT_RIG,i,0)
      t.rigs.forEach((rig,i)=>{if(rig)g.act(K.ACT_RIG,i,rig)})
    }
    this.close()
    g.toast('Table rigged'+(s.parked?' · Launch when ready':''))
  }
  confirmDock(){
    this.show('confirm-rig',label('Ball in play','Return to trough?',
      'You’ll lose the live chain and the unbanked pot'+(this.s.pot?' worth '+number(this.m.stat(7))+' ingots':'')+'. Your order and fittings are safe. Launch to restart the clockwork.')+
      '<div class="stack">'+btn('draft','Keep playing this ball')+btn('dock','Dock & apply','gold')+'</div>',{back:()=>this.rig(false)})
  }
  settings(){
    const {g,s}=this,o=g.options
    const opt=(id,desc,on=o[id])=>`<button class="opt" data-do="option" data-opt="${id}" aria-pressed="${!!on}">${desc}<i class="slider"></i></button>`
    const level=(id,desc)=>`<label class="level">${desc}<input type="range" min="0" max="100" step="5" data-opt="${id}" value="${o[id]}"><output id="${id}Level">${o[id]}%</output></label>`
    this.show('settings',label('At the desk','Settings')+
      `<div class="tuning">
        ${opt('mute','Mute all sound')}
        ${level('music','Music')+level('effects','Effects')+level('speech','Voices')}
        ${opt('captions','Speech captions')+opt('coach','Iona’s spoken tips')}
        ${opt('reduce','Reduce motion')+opt('flashes','Light bursts')}
        ${g.vault.get(keys.chime)?opt('midnight','Midnight enamel'):''}
        ${opt('guide','Aim assist',s.guide)}
        <p class="quiet">Assist steers return shots toward targets and adds a little reach. Tap Launch or press Space to shoot without timing the spring.</p>
        <h3>Play speed</h3>
        <div class="radios">${[.6,.8,1].map(v=>`<button data-do="speed" data-x="${v}" aria-pressed="${o.speed===v}">${Math.round(v*100)}%</button>`).join('')}</div>
        <p class="quiet">Slows the action and timers together. Full rewards at every speed.</p>
        ${btn('resume','Resume','gold full',{},'play')}
      </div>`)
  }
  adjust(el){
    if(el.type!=='range')return
    const opt=el.dataset.opt
    this.g.options[opt]=Number(el.value)
    set(opt+'Level',el.value+'%')
    this.g.settings()
  }
  help(){
    const pad=this.g.controls.kind==='gamepad'
    this.show('help',label('Forewoman’s handbook','How to play')+
      `<div class="guide">
        <section><h3>1 · Catch a star</h3><p>Tap <b>Launch</b> or hold it and release in the gold band for a skill shot. Flip by tapping either side of the field. Hold a flipper to cradle a slower star, then release to shoot. <b>Nudge</b> saves a close call. The first few seconds have ball save and there’s no life limit.</p></section>
        <section><h3>2 · Light the mold</h3><p>Hit ${this.m.stat(3)} bumpers. When the bell lights, aim for it or press <b>${pad?'A':'Pour'}</b> to guide a star in. On <b>Cool</b>, collect the pot. Switch the route to <b>Hot</b> to grow it. Go Cool again to bank before a drain. Three hot passes and a cool pour win a jackpot.</p></section>
        <section><h3>3 · Put bronze to work</h3><p>Fit the <b>Apprentice Hammer</b> for 205 ingots. It works while you plan. <b>Clockwork</b> adds a Spring Winder and Auto-flippers. Build a chain of eight strikes for a jackpot. Fill the star ring for multiball.</p></section>
        <section><h3>4 · Wake the city</h3><p>Select the district name for your order. Spend freely. Every ingot earned counts. Finish the order and choose <b>Cast the bell</b> to change the table and raise earnings by 35% of base. After two bells, order a part to fit itself once when affordable.</p></section>
        <section class="controlSheet"><h3>Controls</h3>
          <table><thead><tr><th>Action</th><th>Keys</th><th>Controller</th></tr></thead><tbody>
            <tr><td>Launch / flip both / pour / ring</td><td>Space</td><td>A</td></tr>
            <tr><td>Flip</td><td>← → or A D</td><td>LB RB or LT RT</td></tr>
            <tr><td>Nudge</td><td>↑ or Z X</td><td>X or ← →</td></tr>
            <tr><td>Change route</td><td>C</td><td>B</td></tr>
            <tr><td>Workshop</td><td>W</td><td>Y</td></tr>
            <tr><td>Clockwork</td><td>T</td><td>↓</td></tr>
            <tr><td>Cast a bell</td><td>B</td><td>↑</td></tr>
            <tr><td>Shift log</td><td>R</td><td>View</td></tr>
            <tr><td>Pause / menu</td><td>Esc / P</td><td>Start</td></tr>
            <tr><td>Rig / help / mute</td><td>G / H / M</td><td>Menu</td></tr>
          </tbody></table>
          <p>In menus, use Tab or the arrows and Enter. On a standard controller, use the stick or D-pad, LB / RB to cycle, A to choose and B to go back.</p>
        </section>
        <p class="quiet">On touch or mouse, tap either half of the cabinet to flip. Pull down in the spring lane and release when the bar reaches gold. You can also tap Launch, or hold and release it. Every action works without dragging.</p>
      </div><div class="two">${btn('settings','Settings')+btn('resume','Play','gold',{},'play')}</div>`)
  }

  log(){
    const {s,m}=this,o=needs(m),thisPlace=city[s.district]
    const row=(k,v)=>`<div class="statPair"><span>${k}</span><b>${v}</b></div>`
    const history=city.slice(0,s.bells).map((d,i)=>
      `<button class="memory" data-do="memory" data-x="${i}">${mark('bell',23)}<span>${d.name}<small>${d.bell}</small></span>${mark('book',18)}</button>`).join('')
    const rule=m.stat(25)?remixes[s.district]:null
    const order=o.concert?'Shoot the glowing bell or wait for Ring to guide a star. All stars are protected. No automation is needed.':
      o.free?(o.bonus?'Complete this remix to earn a permanent seal. '+seals[s.district][2]:'Keep playing for a new high score or switch to a remix for a cabinet seal.'):
      thisPlace.why+' Every ingot you earn counts, even if you spend it.'
    this.show('log',label(o.task+(s.encore?' · Encore '+s.encore:''),o.label,order)+
      `<div class="ledger">
        ${o.concert?row('Notes played',s.note+' / 13')+row('Next bell',city[m.stat(8)].bell):o.free?row('Table score',number(s.run_score))+row('Best score',number(s.best[s.district]))+(o.bonus?row(o.order,o.count2+' / '+o.goal2):''):row('Ingots forged',number(s.progress)+' / '+number(o.target))+row(o.order,o.count2+' / '+o.goal2)+(s.district?row('Cool pours',s.poured+' / '+m.stat(1)):'')}
      </div>
      ${o.canCast?btn('cast','Cast '+thisPlace.bell,'gold full',{},'bell'):o.free?btn('tables','Change table','gold full',{},'star'):''}
      ${rule?'<section class="pocket"><h3>'+rule[0]+'</h3><p>'+rule[1]+'</p>'+(o.bonus?'<p>Time '+stopwatch(s.race_time)+' · Best '+stopwatch(s.records[s.district])+'</p>':'')+'</section>':''}
      <div class="two">${btn('resume','Resume',o.canCast||o.free?'':'gold',{},'play')+(o.concert?btn('intro','Hear the call'):btn('rig','Rig table','',{},'gear'))}</div>
      <div class="ledger">
        ${row('Score',number(s.score))+row('Bells cast',s.bells+' of 6')+row('Total earned',number(s.earned))+
          row('Foundry bonus','+'+Math.round((m.stat(5)-1)*100)+'%')+row('Bumper strikes',number(s.hits))+row('Best chain',s.highest)+
          row('Pours',number(s.pours))+row('Orbits',number(s.orbits))+row('Splits',number(s.splits))+row('Jackpots',number(s.jackpots))}
      </div>
      ${s.bells&&!o.concert?'<section class="pocket"><h3>'+driveNames[s.drive]+'</h3><p>'+drives[s.drive]+'</p></section>':''}
      ${history?'<h3>District bells</h3><div class="archives">'+history+'</div>':''}
      ${s.won?btn('seals','Cabinet seals','full',{},'star'):''}
      <div class="two">${btn('saves','Saves & reset')+btn('help','How to play')}</div>`)
  }
  saves(){
    const {g,s,m}=this
    const bad=this.blockSave,exists=!!(g.vault.undo||g.vault.get(keys.undo))
    this.show('saves',label('Your device','Saves & reset',
      bad?'Import a backup or start a fresh shift. An unreadable save will only be replaced when you choose.':
      g.vault.ok?'Your shift saves after purchases and every six seconds. Download a copy before moving devices or clearing site data.':
      'Storage is unavailable. Download a copy before closing this window.')+
      `<section class="recap"><span class="eyebrow">Current shift</span><h3>${city[s.district].name} · ${s.bells} bells</h3>
        <p>${number(s.score)} points · ${number(s.ingots)} ingots</p>
        <p class="quiet">The workshop runs at 25% speed for up to ${m.stat(11)/3600} hours away. Stars and orders wait for you. Imports resume at the moment of export.</p></section>
        <div class="stack">
          <input id="loadfile" type="file" accept=".json,application/json" hidden>
          ${bad?'':btn('export','Export save','gold',{},'download')}
          ${btn('import','Import save','',{},'upload')+(exists?btn('undo','Restore before last change','',{},'back'):'')+
          btn('reset','New game','quietButton',{},'reset')}
        </div>`,{close:!bad,back:bad?()=>this.failedSave():undefined})
  }
  async load(file){
    if(!file)return
    const token=this.token
    try{
      if(file.size>32768)throw Error()
      const data=await file.text()
      if(token!==this.token)return
      this.reviewSave(inspect(this.g.module,data))
    }catch{
      if(this.token===token){
        $('loadfile').value=''
        this.flash('Invalid save file. Your current shift is safe.')
      }
    }
  }
  reviewSave(info,undo=false){
    this.candidate=info.machine
    const {s}=info.machine
    const saved=new Date(info.stamp)
    const desc=city[s.district].name+' · '+s.bells+' bells · '+number(s.score)+' points'
    this.show('change',label('Save verified',undo?'Restore backup?':'Import this shift?',
      desc+'. '+(Number.isFinite(saved.getTime())?'Saved '+saved.toLocaleString()+'. ':'')+(this.blockSave?'':'We’ll keep a backup of your current shift.'))+
      '<div class="stack">'+btn('saves','Go back')+btn('useFile',undo?'Restore':'Import','gold')+'</div>',
      {back:()=>this.saves()})
  }
  failedSave(){
    this.blockSave=true
    this.show('unreadable',label('Save recovery','File unreadable','This browser’s local save couldn’t be verified. You can load a previously exported file or start a fresh game.')+
      '<div class="stack">'+btn('saves','Open saves','gold')+btn('reset','New game')+'</div>',{close:false})
  }
  conflict(){
    this.show('conflict',label('Shift suspended','Another tab is playing',
      'We paused this copy to protect the other shift. Export your progress here before reloading the latest save.')+
      '<div class="stack">'+btn('export','Export this tab','',{},'download')+btn('reload','Load latest save','gold')+'</div>',
      {close:false})
  }
  confirmReset(){
    this.show('reset',label('Start over','Begin a new game?',
      (this.blockSave?'This replaces the damaged save.':this.g.started?'Your current game will move to the backup slot, replacing the last backup. Your settings stay.':'Begin at Low Quay with an empty cabinet. Your settings stay.'))+
      '<div class="stack">'+btn('saves','Keep current shift')+btn('startOver','Start over','gold')+'</div>',
      {back:()=>this.saves()})
  }
  district(n,memory=false){
    const d=city[n-1],finished=n===6
    const id=['windows',null,null,'answer','tune','six'][n-1]
    const story=id?speaker('Iona',lines[id].text):''
    const after=memory?btn('log','Back to log','',{},'back'):
      finished?btn('intro','Listen at the grate','gold',{},'note'):
        btn('resume','Open '+city[n].name,'gold',{},'play')+btn('rig',n===1?'Choose a drive':'Rig table','',{},'gear')
    this.show('district',`<div class="crest">${mark('bell',42)}</div>`+
      label(d.name+' · Bell '+roman[n-1],d.bell)+
      `<p class="story">${d.story}</p>${story}<section class="pocket"><h3>${finished?'The answer':'Inside the cabinet'}</h3>
        <p>${d.change}${!finished?' All income now +'+Math.round(n*35)+'%.':''}${n===1?' Choose a drive between balls.':n===2?' You can now order a part to fit automatically.':''}</p></section>
        <div class="stack">${after}</div>`,
      {close:memory||!finished,back:memory?()=>this.log():finished?()=>this.intro():undefined})
    if(id)this.g.say(id,true)
    if(finished&&!memory)this.g.audio.cue('sky')
  }
  intro(n=0){
    const word=['below','night'][n]
    const copy=n?'For six hundred years the night shift has held the sky above the chimneys. Six bells could take the weight.':'A grate rattles. Far below, someone knocks the rhythm back. The whole city is standing on the roof of another foundry.'
    this.show('intro',label('Under the works',n?'The night shift':'A voice below')+
      '<p class="story">'+copy+'</p>'+speaker('Orrin',lines[word].text)+
      (n?'<section class="pocket"><h3>Play the concert</h3><p>Strike the lit bell. After a short beat you can also press Ring to guide a star. Play three phrases together. Your stars can’t drain away.</p></section>':'')+
      (n?btn('resume','Begin the concert','gold full',{},'note'):btn('nextIntro','Who’s there?','gold full')),
      {close:false,back:()=>this.play()})
    this.g.say(word,true)
  }
  victory(){
    this.show('victory',`<div class="lastChord">${mark('bell',60)}
        ${label('All six bells','The city rings')}
        <div class="carillon">${city.map((_,i)=>'<i style="--n:'+i+'">'+mark('bell',26)+'</i>').join('')}</div>
        ${btn('dawn','Look up','gold full',{x:0},'star')}</div>`,{close:false,back:()=>this.ending(0)})
    this.g.audio.cue('sky')
  }
  ending(i){
    const e=endings[i],last=i===endings.length-1
    this.show('ending',`<div class="sunrise" role="img" aria-label="Iona and Orrin watch the sun rise over the foundry."></div>
      <div class="afterglow">${label('Morning · '+roman[i],e.title)}
      <p class="story">${e.text}</p>${speaker(e.name,lines[e.id].text)}
      ${last?btn('credits','Roll credits','gold full'):btn('dawn','Continue','gold full',{x:i+1},'arrow')}</div>`,
      {close:false,back:()=>last?this.credits():this.ending(i+1)})
    this.g.say(e.id,true)
  }
  credits(){
    const {s}=this,fin=s.mode===2
    const played=s.parts.slice(0,96).filter(Boolean).length
    this.show('credits',label(fin?'The city is awake':'Credits','Starbell Foundry')+
      (fin?`<div class="recap"><h3>Six bells cast</h3><p>${number(s.score)} points · ${played} fittings · ${number(s.jackpots)} jackpots</p></div>`:'')+
      `<div class="creditList">
      <h3>A game by nearbycoder</h3><p>Built with OpenAI Codex · Blood & WebAssembly</p>
      <p>Art made with OpenAI ImageGen<br>Original music, effects and voices made with Sound</p>
      <p>Iona · The forewoman<br>Orrin · Keeper of the night shift</p>
      <p>Cinzel by Natanael Gama<br>Barlow by Jeremy Tribby</p>
      <b>For everyone still up when the sun comes out.</b></div>
      <div class="small-links"><a href="https://github.com/nearbycoder/starbell-foundry" rel="noopener" target="_blank">Source & licenses</a>
      <a href="https://buymeacoffee.com/nearbycoder" target="_blank" rel="noopener">Buy a coffee</a></div>
      ${fin?btn('tables','Enter free forge','gold full',{first:1},'star'):btn('resume','Back to play','gold full',{},'play')}`,
      {close:!fin,back:fin?()=>this.tables():undefined,focus:fin?'[data-do="tables"]':'[data-do="resume"]'})
  }

  tables(district=this.s.district,remix=this.s.remix){
    const {s,m,g}=this
    if(!s.won)return
    this.mapChoice=[district,remix]
    const current=s.mode===3,trial=inspect(g.module,serialize(m)).machine
    trial.act(K.ACT_FREE,district,remix)
    const goal=trial.stat(15)
    const card=city[district],rule=remixes[district],seal=seals[district],held=!!(s.medals&1<<district)
    const list=city.map((d,i)=>`<button data-do="district" data-x="${i}" aria-pressed="${district===i}">${mark(s.medals&1<<i?'star':'bell',20)}${d.name}</button>`).join('')
    this.show('tables',label('All eight benches unlocked','Free forge',
      'Play for high scores with all six bells and your current fittings. Remixes offer permanent cabinet seals.')+
      `<div class="tablePicker">${list}</div>
        <section class="pocket">
          <div class="radios"><button data-do="remix" data-x="0" aria-pressed="${remix===0}">Classic</button><button data-do="remix" data-x="1" aria-pressed="${remix===1}">Remix</button></div>
          <h3>${remix?rule[0]+' · '+goal+' '+seal[1].toLowerCase():card.name}</h3>
          ${remix?'<p>'+rule[1]+'</p><p class="quiet">Best '+stopwatch(s.records[district])+' · Clock starts on launch</p>':''}
          <p>${remix?(held?'Seal earned. ':seal[0]+' seal. ')+seal[2]+' Finish a contract for 2,500 ingots.':'No orders. No time limit. Your best here is '+number(s.best[district])+' points.'}</p>
        </section>
        ${btn('free','Start '+card.name+(remix?' remix':''),'gold full',{x:district,y:remix,first:1},'play')}
        ${current?btn('resume','Keep current table','full'):''}
        <div class="two">${btn('seals','Cabinet seals','',{},'star')+btn('concert','Play concert','',{},'note')+
          btn('replay','New encore','',{},'reset')+btn('saves','Saves & reset','',{},'download')}</div>`,
      {close:current,back:current?undefined:()=>this.credits(),focus:'[data-do="district"][aria-pressed=true]'})
  }
  seals(){
    const {s}=this
    this.show('seals',label('Remix rewards','Cabinet seals','Finish a district’s remix to keep its bonus in free forge and future encores.')+
      `<div class="sealList">${seals.map(([title,,copy],i)=>`<div class="seal ${s.medals&1<<i?'earned':''}">
        ${mark(s.medals&1<<i?'star':'lock',27)}
        <div><h3>${title}</h3><b>${city[i].name} · ${stopwatch(s.records[i])}</b><p>${copy}</p></div></div>`).join('')}</div>
        ${s.mode===0?btn('log','Shift log','full'):btn('tables','Choose table','gold full')}`,
      {close:s.mode!==2,back:()=>s.mode===0?this.log():this.tables()})
  }
  changeMode(cmd,x,y,confirm=false){
    const {s,g,m}=this
    if(!s.won)return
    const replay=cmd==='replay',concert=cmd==='concert'
    if(!confirm&&(replay||s.mode===3&&(s.run_score>0||s.active))){
      const head=replay?'Encore '+Math.min(3,s.encore+1):concert?'Return to the concert?':'Start a fresh table?'
      const body=replay?'Begin at Low Quay with remix rules, harder orders, fresh fittings and no ingots. Keep your seals and table records. Your previous game goes to the backup slot.':
        'Your score for this table and any unfinished contract will restart. Your fittings, ingots, records and seals stay.'
      this.show('changeTable',label('Free forge',head,body)+'<div class="stack">'+btn('backMap','Back')+
        btn('changeMode',replay?'Begin encore':'Continue','gold',{x:x||0,y:y||0,mode:cmd})+'</div>',
        {back:()=>this.tables(...this.mapChoice)})
      return
    }
    if(replay)g.vault.backup(m)
    const action=replay?K.ACT_REPLAY:concert?K.ACT_CONCERT:K.ACT_FREE
    if(!g.act(action,x||0,y||0)){this.flash('Choose a different table.');return}
    g.view.clear()
    g.events.clear()
    g.audio.silence()
    g.hud.voicing=false
    $('speaker').classList.remove('talking')
    $('caption').hidden=true
    g.audio.cue(concert?'sky':replay?'sparks':'foundry')
    this.close()
    if(concert)this.intro()
    else if(replay)g.toast('Encore '+s.encore+' · The city sleeps again.')
    else g.toast(city[s.district].name+' · '+(s.remix?'Remix':'Free forge'))
  }
  action(cmd,x,y,b){
    const {g,m,s}=this
    switch(cmd){
      case 'directory':this.directory();break
      case 'branch':this.shop(undefined,x,'[data-do="branch"][aria-pressed="true"]');break
      case 'part':this.shop(x,this.branch);break
      case 'returnShop':this.shop(this.pick,this.branch);break
      case 'pin':this.purchase(x,1,true);break
      case 'buy':this.purchase(x);break
      case 'five':this.purchase(x,5);break
      case 'confirmBuy':this.purchase(x,1,false,true);break
      case 'confirmPin':this.purchase(x,1,true,true);break
      case 'refunds':this.refunds();break
      case 'refund':this.refund(x);break
      case 'confirmRefund':{
        if(s.active&&!g.act(K.ACT_DOCK))return
        const sum=m.part(x,5)
        if(g.act(K.ACT_REFUND,x)){this.shop();this.flash('Returned '+number(sum)+' ingots.')}
        break
      }
      case 'rigTab':case 'layout':case 'socket':case 'rigItem':case 'drive':case 'automatic':{
        const draft=this.draft
        if(cmd==='rigTab')this.rigTab=x
        if(cmd==='socket'){this.rigTab=0;this.socket=x}
        if(cmd==='layout')draft.act(K.ACT_LAYOUT,x)
        if(cmd==='rigItem')draft.act(K.ACT_RIG,this.socket,x)
        if(cmd==='drive'){
          draft.act(K.ACT_DRIVE,x)
          this.previewDrive=x
        }
        if(cmd==='automatic')draft.act(K.ACT_AUTOMATIC,1-draft.s.auto)
        const selector='[data-do="'+cmd+'"]'+(Number.isFinite(x)?'[data-x="'+x+'"]':'')
        this.rig(false,(b.closest('.rigControls')?'.rigControls ':'')+selector)
        break
      }
      case 'applyRig':if(x&&s.active)this.confirmDock();else this.commitRig(x);break
      case 'dock':this.commitRig(true);break
      case 'draft':this.rig(false);break
      case 'cast':if(!g.act(K.ACT_CAST))this.log();break
      case 'option':{
        const id=b.dataset.opt
        if(id==='guide')g.act(K.ACT_AIM,1-s.guide)
        else g.options[id]=!g.options[id]
        b.setAttribute('aria-pressed',!!(id==='guide'?s.guide:g.options[id]))
        g.settings()
        break
      }
      case 'speed':
        g.options.speed=x
        for(const el of b.parentNode.children)el.setAttribute('aria-pressed',el===b)
        g.settings();break
      case 'export':download(m);break
      case 'import':$('loadfile').click();break
      case 'undo':
        try{
          const info=g.vault.recover()
          if(!info)throw Error()
          this.reviewSave(info,true)
        }catch{this.flash('Backup could not be verified.')}
        break
      case 'useFile':g.restore(this.candidate);this.candidate=null;break
      case 'reset':this.confirmReset();break
      case 'startOver':g.reset();break
      case 'reload':location.reload();break
      case 'memory':this.district(x+1,true);break
      case 'intro':this.intro();break
      case 'nextIntro':this.intro(1);break
      case 'dawn':this.ending(x);break
      case 'district':this.tables(x,this.mapChoice[1]);break
      case 'remix':this.tables(this.mapChoice[0],x);break
      case 'backMap':this.tables(...this.mapChoice);break
      case 'seals':this.seals();break
      case 'free':case 'concert':case 'replay':this.changeMode(cmd,x,y);break
      case 'changeMode':this.changeMode(b.dataset.mode,x,y,true);break
    }
  }
}
