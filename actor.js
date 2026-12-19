// The learner is drawn in layers. Each portrait has its own SVG paint definitions.
let nextActor=0
function portrait(v){
 const girl=isGirl(v),id='learner-'+(++nextActor)+'-'
 const paints={
  skin:girl?['#ffdfba','#ffe2c3','#ffcbab','#fcab8b']:['#ffe7d1','#ffead4','#ffd8ba','#f9b093'],
  hair:girl?['#724452','#532e47','#37253e','#221e35']:['#f4be56','#e9973b','#b8662e','#894027'],
  fringe:girl?['#875254','#55314a','#40263f']:['#ffdc77','#ffc252','#e48b2a'],
  iris:girl?['#291a32','#924749','#ed9b40','#ffe27a']:['#0f2848','#1c5f9e','#40a8ed','#b1f3ff'],
  coat:girl?['#8c77d3','#5e559b','#3e376a']:['#4789cc','#235695','#153865'],
  white:['#fffdf2','#eef2fc','#bdd1ea'],
  shade:['#3a4868','#14243d','#1c2940'],
  trim:['#fff6ad','#ffbf46','#e97929']
 }
 const gradients=Object.entries(paints).map(([k,cs])=>'<linearGradient id="'+id+k+'" x2="0%" y2="100%">'+cs.map((c,i)=>'<stop offset="'+i/(cs.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>').join('')
 const star='<path d="M0-14 Q2-2 12 0 Q2 2 0 14 Q-2 2-12 0 Q-2-2 0-14" fill="#fffdeb" stroke="none"/>'
 const eye=(flip)=>`<g transform="translate(${flip?362:238} 222) scale(${flip?-1:1} 1)">
 <path class="brow" d="M-40 -49 Q-22 -66 14 -54 Q27 -50 32 -45 Q23 -45 8 -48 Q-17 -53 -40 -44Z" fill="${girl?'#482f40':'#9e5229'}" stroke="none"/>
 <g class="lids">
 <path d="M-37 2Q-39 -31 -5 -34 Q28 -33 36 5 Q33 32 -3 33 Q-35 32 -37 2Z" fill="#fffdf4" stroke="none"/>
 <path d="M-35 -4 Q-12 -40 33 -5 Q22 -35 -5 -35 Q-34 -34 -35 -4" fill="#e7dbe6" stroke="none"/>
 <g class="gaze">
 <ellipse cx="2" cy="0" rx="25" ry="31" fill="url(#${id}iris)" stroke="#1c1e36" stroke-width="3"/>
 <ellipse cx="2" cy="-4" rx="14.5" ry="21" fill="#111b32" stroke="none"/>
 <path d="M-16 13 Q2 32 20 11 Q17 27 3 28 Q-10 28 -16 13" fill="#fffac1" opacity=".6" stroke="none"/>
 <circle cx="${flip?14:-10}" cy="-15" r="8" fill="white" stroke="none"/>
 <circle cx="${flip?-8:15}" cy="9" r="3.8" fill="#fffce3" stroke="none"/>
 <circle cx="1" cy="23" r="2.6" fill="white" stroke="none"/></g>
 <path d="M-36 12 Q-44 -21 -18 -31 Q13 -46 36 1 Q20 -56 -34 -32 L-48 -38 Q-45 -28 -38 -24 Q-44 -7 -36 12" fill="#261b31" stroke="#271b2e" stroke-width="2.5"/>
 ${girl?'<path d="M-33 -20Q-48 -23 -51 -30 Q-47 -15 -34 -15" fill="#241b30" stroke-width="2"/>':''}
 <path d="M-28 25Q-22 31 -13 31" fill="none" stroke="#a05c55" stroke-width="2.4"/>
 </g>
 <path class="shut" d="M-37 6Q-9 23 32 6" fill="none" stroke="#311f39" stroke-width="6"/>
 </g>`
 const hair=girl?`
 <path d="M156 210Q132 159 153 98Q175 19 258 24Q335 -7 399 53Q459 90 439 211L423 236L409 167L387 131Q382 153 402 179 Q346 163 322 117Q325 151 341 171Q277 150 255 105Q247 157 188 181L200 151Q175 175 177 222L161 241Z" fill="url(#${id}fringe)"/>
 <path d="M165 168Q165 53 272 41Q192 47 165 168 M310 41Q424 43 436 156Q398 67 310 41" fill="#ffbe89" opacity=".58" stroke="none"/>
 <path d="M183 111Q206 65 264 68L247 77L274 70L267 87 Q224 82 202 110L210 94Z M286 62Q353 53 405 112L383 101L386 113Q339 80 307 86L312 76Z" fill="#e7968b" stroke="none" opacity=".38"/>
 <path d="M175 149Q152 222 171 301L162 289Q175 344 190 356Q183 299 197 238Q176 205 205 147" fill="url(#${id}hair)"/>
 <path d="M406 150Q431 190 410 242Q396 289 416 336Q433 298 426 244L433 266Q444 223 424 167" fill="url(#${id}hair)"/>
 <g transform="translate(409 143) rotate(22)"><path d="M-23 0H13" stroke="#f9b651" stroke-width="9"/>${star}</g>
 <path d="M392 152L422 166" stroke="#ffdd83" stroke-width="6"/>`:`
 <path d="M168 228Q153 195 151 176Q141 181 134 177Q146 163 140 139Q132 99 168 77L149 72Q170 50 213 55Q241 27 293 35Q333 9 360 16L344 32Q401 26 432 64L414 63Q464 98 449 139L462 129Q462 158 440 181L426 225L409 192Q409 144 374 112Q349 149 274 163L287 147Q245 181 199 167L214 154Q179 149 177 195Z" fill="url(#${id}fringe)" stroke="#673622"/>
 <path d="M145 138Q146 95 195 70Q154 97 145 138 M178 70Q220 51 256 65Q228 47 178 70 M226 54Q257 29 304 43Q327 22 349 21L338 33L341 27Q322 33 308 51Z" fill="#fff5ca" stroke="none"/>
 <path d="M151 163Q163 113 193 108Q223 88 269 91L240 103Q291 102 330 67Q299 113 211 128Q169 128 151 163 M341 44Q414 28 435 101Q389 58 363 69L371 60L345 59L361 52Z" fill="#fff2ac" stroke="none" opacity=".84"/>
 <path d="M159 183Q164 146 204 142Q248 146 306 108Q282 139 244 154Q318 140 355 90Q347 119 326 134Q370 109 380 85Q392 110 417 126Q403 123 393 116Q414 142 419 173Q432 158 436 137L432 179L446 164L427 216L410 190Q407 145 374 112Q349 149 274 163L287 147Q245 181 199 167L214 154Q179 149 177 195L168 225Z" fill="#b56028" stroke="none" opacity=".56"/>
 <path d="M174 145Q194 117 238 116M300 86Q321 77 330 64M380 61Q406 68 416 89M165 114Q172 102 182 95" stroke="#fff6c9" stroke-width="4.5" opacity=".88"/>
 <path d="M202 148Q233 154 264 131M391 95Q403 113 414 116M318 52Q330 44 352 42" stroke="#ae5b25" stroke-width="2.8"/>
 <g fill="#984d32" stroke="none" opacity=".6">
 ${[[-95,255],[-83,263],[-71,257],[-58,264],[-35,253],[-22,259]].map(([x,y],i)=>[1,-1].map(dir=>'<circle cx="'+(300+dir*x)+'" cy="'+(y+(dir<0?3:0))+'" r="'+(i%2?1.9:2.25)+'"/>').join('')).join('')}
 </g>
 <g fill="none" stroke="#29344a" stroke-width="5.3">
 <path d="M178 209L194 212M281 215Q300 204 319 215M406 212L422 209"/>
 <ellipse cx="237" cy="220" rx="45" ry="41"/><ellipse cx="363" cy="220" rx="45" ry="41"/>
 <path d="M200 204Q206 190 222 186 M325 204Q333 190 348 186" stroke="#f9edc0" stroke-width="2.3" opacity=".9"/>
 </g>`
 return `<div class="portrait"><svg class="actor" role="img" aria-label="${esc(v?.name||'Stefan')}" viewBox="0 0 600 630" fill="none" stroke="#192035" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
 <defs>${gradients}<radialGradient id="${id}blush"><stop stop-color="#f88c82" stop-opacity=".65"/><stop offset="1" stop-color="#feaa8c" stop-opacity="0"/></radialGradient></defs>
 <g class="breathing">
 ${girl?`<g class="tail"><path d="M185 116Q113 42 76 149Q52 233 123 315L113 281Q148 316 106 391L128 384Q118 430 85 455Q174 457 195 364Q211 297 166 247L184 257Q159 207 191 158" fill="url(#${id}hair)"/><path d="M95 129Q72 170 108 237Q90 186 113 135M166 352Q158 398 119 435Q177 408 166 352" fill="#bd777e" stroke="none"/><path d="M133 144Q146 98 188 92L192 120L151 183Z" fill="url(#${id}trim)"/></g>`:''}
 <path d="M243 371Q181 319 161 399Q99 414 70 544L54 663H544Q526 436 445 405Q411 325 357 370Z" fill="url(#${id}coat)"/>
 <path d="M188 399Q128 415 107 495L73 620L153 633L200 500Z M409 395Q483 422 498 501L527 622H449L399 484Z" fill="url(#${id}white)"/>
 <path d="M131 461Q151 418 180 422M470 462Q446 418 420 422" stroke="#fff1c4" stroke-width="5"/>
 <path d="M175 454Q150 499 150 644H450Q450 514 421 459L375 400L212 407Z" fill="url(#${id}coat)"/>
 <path d="M228 398L300 514L374 398Z" fill="url(#${id}white)"/>
 <path d="M265 314L262 370L246 380Q300 433 355 380L338 370L335 318Z" fill="url(#${id}skin)" stroke="#713c39"/>
 <path d="M265 334Q298 354 335 327L337 365Q286 382 262 363" fill="#e99173" stroke="none"/>
 <path d="M257 359Q187 307 152 398Q173 414 181 462Q241 465 298 529Q270 425 211 392Q231 386 259 394Z" fill="url(#${id}shade)"/>
 <path d="M344 359Q418 305 448 398Q425 413 419 462Q362 464 302 529Q333 422 390 392Q371 384 341 394Z" fill="url(#${id}shade)"/>
 <path d="M172 398Q192 412 198 445Q251 451 283 499 M428 398Q408 412 402 445Q349 451 317 499" stroke="url(#${id}trim)" stroke-width="6"/>
 <path d="M300 518V637" stroke="#26334b" stroke-width="11"/><path d="M300 520V637" stroke="#d6ebec" stroke-width="3"/>
 <path d="M233 460L228 547 M367 460L372 547" stroke="#fff8da" stroke-width="7"/>
 <path d="M228 544L227 559 M372 544L373 559" stroke="#f3bc54" stroke-width="8"/>
 <g transform="translate(409 513)"><circle r="27" fill="#183450" stroke="#b0e8de" stroke-width="3"/>
 <g stroke="#81e5e0" stroke-width="2"><ellipse rx="21" ry="8" transform="rotate(35)"/><ellipse rx="21" ry="8" transform="rotate(-35)"/></g><circle r="5" fill="#ffd06f" stroke="none"/></g>
 <g class="actorHead">
 <path d="M168 208Q141 297 216 337L202 309Q256 363 388 326L382 344Q450 292 431 206Z" fill="url(#${id}hair)"/>
 ${[0,1].map(i=>`<g transform="translate(${i?600:0} 0) scale(${i?-1:1} 1)"><path d="M184 216Q144 191 142 229Q141 264 187 276Z" stroke="#663d39" fill="url(#${id}skin)"/><path d="M156 234Q169 213 180 248Q164 239 167 255" stroke="#d8826b" stroke-width="5"/></g>`).join('')}
 <path d="M172 187C177 88 228 65 300 65C381 65 425 101 428 191L422 250C418 306 338 354 300 354C262 354 181 305 178 250Z" fill="url(#${id}skin)" stroke="#6f403c"/>
 <path d="M176 207L189 196L189 205Q211 197 243 165L237 189Q279 178 306 142Q340 182 388 184L381 155L419 199L421 137L219 67Z" fill="#e79370" stroke="none" opacity=".52"/>
 <ellipse cx="211" cy="269" rx="40" ry="20" fill="url(#${id}blush)" stroke="none"/><ellipse cx="389" cy="269" rx="40" ry="20" fill="url(#${id}blush)" stroke="none"/>
 ${eye(false)}${eye(true)}
 <path d="M298 256L294 263L300 265" stroke="#d78565" stroke-width="2.7"/>
 <path d="M293 317Q300 320 307 317" stroke="#de9378" stroke-width="2.1"/>
 <g class="mouth" transform="translate(300 294)">
 <path class="smile" d="M-25 -4 Q-3 13 25 -4" stroke="#723731" stroke-width="4.4"/>
 <g class="lips"><path d="M-27 -6Q0 -2 27 -6C24 22 -24 22 -27 -6Z" fill="#8a3442" stroke="#632939" stroke-width="3"/>
 <path d="M-18 8Q0 -1 18 8Q0 22 -18 8" fill="#fa8f99" stroke="none"/><path d="M-24 -5Q0 -1 24 -5L22 0Q0 5 -22 0Z" fill="#fff9f1" stroke="none"/></g></g>
 ${hair}
 </g>
 <g class="waveArm">
 <path d="M464 581Q424 543 457 470L480 354L554 362L554 490Q560 572 512 593Z" fill="url(#${id}coat)"/>
 <path d="M531 381L547 383L543 491Q544 531 525 546" stroke="#e8f6ff" stroke-width="11"/>
 <g class="palm">
 <path d="M489 369L488 351Q466 334 458 307L439 274C431 256 446 251 457 263L476 282L465 220Q462 198 478 201Q488 202 491 225L499 254L499 198C500 175 521 174 523 199L524 250L532 206C537 185 557 191 555 212L549 260L561 227C570 209 586 222 579 241L567 287Q565 329 543 349L539 373Z" fill="url(#${id}skin)" stroke="#733d42"/>
 <path d="M476 282Q505 286 512 313M511 280Q531 271 551 282M491 332Q506 341 538 338" stroke="#dc886c" stroke-width="3"/>
 </g>
 <path d="M476 347L556 355L556 391L471 383Z" fill="url(#${id}white)"/>
 <path d="M477 357L551 365" stroke="#e6ab43" stroke-width="5"/>
 </g></g></svg></div>`
}
// SpeechSynthesis exposes boundaries but not the audio samples. For local WAV
// playback, follow the energy in each 25 ms window of the actual sound.
function wavLevels(buffer){
 const d=new DataView(buffer)
 if(d.getUint16(20,true)!==1||d.getUint16(34,true)!==16)return
 const stride=Math.floor(d.getUint32(28,true)/40/2)*2
 let start=12
 while(start+8<buffer.byteLength&&d.getUint32(start)!==0x64617461)start+=8+d.getUint32(start+4,true)
 if(start+8>=buffer.byteLength||stride<2)return
 const levels=[]
 for(let i=start+8;i+stride<=buffer.byteLength;i+=stride){
  let sum=0
  for(let j=i;j<i+stride;j+=2)sum+=d.getInt16(j,true)**2
  levels.push(Math.min(1,Math.max(0,(Math.sqrt(sum*2/stride)-90)/2500)))
 }
 return levels
}
let mouthFrame=0,anchorTime=0,anchorIndex=0
function mouthStop(){
 cancelAnimationFrame(mouthFrame)
 const actor=main.querySelector('.actor')
 if(actor){actor.classList.remove('saying');actor.querySelector('.lips').removeAttribute('transform')}
}
function mouthStart(line,audio,levels){
 mouthStop()
 const actor=main.querySelector('.actor')
 if(!actor)return
 const lips=actor.querySelector('.lips')
 const start=performance.now()
 anchorTime=start;anchorIndex=0
 let size=0
 function draw(now){
  if(!speaking||!actor.isConnected)return
  const elapsed=now-anchorTime
  const index=anchorIndex+Math.floor(elapsed/83)
  const letter=line[index]||''
  const pause=/[!?。？！；，、,.:]/.test(letter)
  const syllable=(now-start)/1000
  const energy=levels?levels[Math.floor(audio.currentTime*40)]||0:
   pause?0:Math.max(0,.48+.41*Math.sin(28*syllable)+.2*Math.sin(17*syllable+.5))
  size+=.57*(energy-size)
  const rounded=/[ouyw]/i.test(letter)
  const w=(rounded ? .60 : .89)+.15*Math.sin(11*syllable)
  actor.classList.toggle('saying',size>.12)
  lips.setAttribute('transform','scale('+w.toFixed(2)+' '+(.23+size*(rounded?1.22:.94)).toFixed(2)+')')
  mouthFrame=requestAnimationFrame(draw)
 }
 mouthFrame=requestAnimationFrame(draw)
}

