const menu=document.getElementById('menu'),nav=document.getElementById('nav');
menu.addEventListener('click',()=>{nav.classList.toggle('open');menu.textContent=nav.classList.contains('open')?'×':'☰';menu.setAttribute('aria-expanded',nav.classList.contains('open'))});
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menu.textContent='☰';menu.setAttribute('aria-expanded','false')}));
document.getElementById('year').textContent=new Date().getFullYear();

// Track the real visible viewport on Android when browser bars or orientation change.
function syncGameViewport(){const vv=window.visualViewport;const h=vv?vv.height:window.innerHeight;const w=vv?vv.width:window.innerWidth;document.documentElement.style.setProperty('--game-vh',Math.round(h)+'px');document.documentElement.style.setProperty('--game-vw',Math.round(w)+'px')}
function setGameModalState(open){document.body.classList.toggle('game-modal-open',open);document.documentElement.classList.toggle('game-modal-open',open);syncGameViewport()}
syncGameViewport();window.addEventListener('resize',syncGameViewport,{passive:true});window.addEventListener('orientationchange',()=>setTimeout(syncGameViewport,180),{passive:true});if(window.visualViewport)window.visualViewport.addEventListener('resize',syncGameViewport,{passive:true});

const modal=document.getElementById('penaltyModal'),openPenalty=document.getElementById('openPenalty'),closePenalty=document.getElementById('closePenalty');
const keeper=document.getElementById('keeper'),ball=document.getElementById('ball'),result=document.getElementById('penaltyResult');
const goalsEl=document.getElementById('goals'),shotsEl=document.getElementById('shotsLeft'),shotButtons=[...document.querySelectorAll('[data-shot]')];
let goals=0,shots=5,gameOver=false;
const positions={left:'22%',center:'50%',right:'78%'};
function updateScore(){goalsEl.textContent=goals;shotsEl.textContent=shots;const best=document.getElementById('bestGoals');if(best)best.textContent=localStorage.getItem('bvBestPenalty')||'0';updateGameRecords()}
function updateGameRecords(){const values={recordCatch:localStorage.getItem('bvBestCatch')||'0',recordMatch:localStorage.getItem('bvBestMatch')||'—',recordQuiz:localStorage.getItem('bvBestQuiz')||'0',recordPenalty:localStorage.getItem('bvBestPenalty')||'0'};Object.entries(values).forEach(([id,value])=>{const el=document.getElementById(id);if(el)el.textContent=value})}
updateGameRecords();
function resetPenalty(){goals=0;shots=5;gameOver=false;result.textContent='You have 5 shots. Can you score them all?';document.getElementById('crowdCheer').textContent='The crowd is ready! 🥁';keeper.style.left='50%';keeper.textContent='🧤';keeper.classList.remove('save');ball.style.left='50%';ball.style.bottom='15px';ball.classList.remove('kick');shotButtons.forEach(b=>b.disabled=false);updateScore();}
function takeShot(direction){
 if(gameOver||shots<=0)return;
 const keeperChoice=['left','center','right'][Math.floor(Math.random()*3)];
 keeper.style.left=positions[keeperChoice];ball.style.left=positions[direction];ball.style.bottom='105px';ball.classList.remove('kick');keeper.classList.remove('save');void ball.offsetWidth;ball.classList.add('kick');
 const scored=direction!==keeperChoice;const cheer=document.getElementById('crowdCheer');
 if(scored){goals++;result.textContent='⚽ GOOOOAL! The crowd goes wild! 🎉';cheer.textContent='🎉 GOAL! GOAL! GOAL! 🎉';sfx('win');}else{keeper.classList.add('save');result.textContent='🧤 WHAT A SAVE! The keeper got there!';cheer.textContent='OHHH! The crowd cannot believe that save!';sfx('lose');}
 shots--;updateScore();
 if(shots===0){gameOver=true;shotButtons.forEach(b=>b.disabled=true);const oldBest=Number(localStorage.getItem('bvBestPenalty')||0);if(goals>oldBest)localStorage.setItem('bvBestPenalty',String(goals));updateScore();let ending=goals>=4?'🏆 CHAMPION! Incredible finishing!':goals>=2?'👏 WELL PLAYED! You had a great shootout!':'🎄 KEEP PRACTISING! The next trophy is yours!';result.textContent=ending+` Final score: ${goals} out of 5 goals.`;cheer.textContent=goals>=4?'🎊 CONGRATULATIONS, CHRISTMAS CHAMPION! 🎊':'Thanks for playing! Have another round!';if(goals>=3)fireworks();sfx(goals>=2?'win':'lose');}
}
openPenalty.addEventListener('click',()=>{setGameModalState(true);modal.classList.add('open');modal.setAttribute('aria-hidden','false');resetPenalty();});
closePenalty.addEventListener('click',()=>{modal.classList.remove('open');modal.setAttribute('aria-hidden','true');setGameModalState(false);});
modal.addEventListener('click',e=>{if(e.target===modal){modal.classList.remove('open');modal.setAttribute('aria-hidden','true');setGameModalState(false);}});
shotButtons.forEach(b=>b.addEventListener('click',()=>takeShot(b.dataset.shot)));
document.getElementById('resetPenalty').addEventListener('click',resetPenalty);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('open')){modal.classList.remove('open');modal.setAttribute('aria-hidden','true');setGameModalState(false);}});

// Story reader: default stories and administrator-published stories open in one reader.
const storyModal=document.getElementById('storyReadModal');
function openStory(titleText,bodyText,imageUrl=''){
 document.getElementById('storyModalTitle').textContent=titleText||'A Christmas story';
 document.getElementById('storyModalBody').textContent=bodyText||'A little Christmas moment to remember.';
 const image=document.getElementById('storyModalImage');if(imageUrl){image.src=imageUrl;image.classList.remove('hidden')}else{image.removeAttribute('src');image.classList.add('hidden')}
 storyModal.classList.add('open');storyModal.setAttribute('aria-hidden','false');
}
function closeStory(){storyModal.classList.remove('open');storyModal.setAttribute('aria-hidden','true')}
document.querySelectorAll('.story a[href="#read"]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();const card=link.closest('.story');const titleText=card.querySelector('h3')?.textContent.replace(/\s+/g,' ').trim();const bodyText=[...card.querySelectorAll('p')].map(p=>p.textContent).join('\n\n');openStory(titleText,bodyText,card.querySelector('img')?.src||'')}));
document.addEventListener('click',event=>{const button=event.target.closest('.story-read-open');if(button)openStory(button.dataset.storyTitle,button.dataset.storyBody,button.dataset.storyImage||'')});
document.getElementById('closeStoryModal').addEventListener('click',closeStory);
storyModal.addEventListener('click',event=>{if(event.target===storyModal)closeStory()});
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeStory()});

// Shared sound effects use the site-wide Christmas music engine.
function sfx(kind='win'){if(window.BVAudio)window.BVAudio.sfx(kind)}

// Gift surprise with animated fireworks canvas.
const giftBtn=document.getElementById('unwrapGift'),giftMsg=document.getElementById('giftMessage'),giftBox=document.querySelector('.surprise-box'),canvas=document.getElementById('fireworks'),ctx=canvas.getContext('2d');
const surprises=['🎄 Your surprise: may your home be full of laughter, warmth and wonderful memories!','🎁 A little gift for you: share kindness today — it is the magic that keeps giving.','⭐ Christmas challenge: send a kind message to someone you have not spoken to in a while.','🍬 Sweet surprise: you deserve a season filled with peace, hope and joy!','🔔 Secret mission: make somebody smile before the day ends.'];
function fireworks(){canvas.width=canvas.clientWidth*devicePixelRatio;canvas.height=canvas.clientHeight*devicePixelRatio;let particles=[];for(let k=0;k<7;k++){let x=Math.random()*canvas.width,y=Math.random()*canvas.height*.75;for(let i=0;i<38;i++){let a=Math.PI*2*i/38,v=1+Math.random()*4;particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:55+Math.random()*25})}}let frame=0;function draw(){ctx.clearRect(0,0,canvas.width,canvas.height);particles.forEach(q=>{q.x+=q.vx;q.y+=q.vy;q.vy+=.025;q.life--;ctx.globalAlpha=Math.max(0,q.life/75);ctx.fillStyle=['#f6d47f','#fff','#e97867','#8fd4ad'][Math.floor(q.life)%4];ctx.beginPath();ctx.arc(q.x,q.y,3*devicePixelRatio,0,Math.PI*2);ctx.fill()});ctx.globalAlpha=1;particles=particles.filter(q=>q.life>0);if(particles.length&&frame++<100)requestAnimationFrame(draw)}draw()}
giftBtn.addEventListener('click',()=>{
 const gifts=window.BVPublishedGifts||[];
 const gift=gifts.length?gifts[Math.floor(Math.random()*gifts.length)]:null;
 const defaults=['A moment of peace, laughter and beautiful memories.','A little reminder: kindness is the best gift to share.','Your Christmas mission: make someone smile today.','May your home be filled with warmth, hope and joy.','A surprise invitation: create one new family tradition.'];
 giftMsg.textContent=gift?`🎁 ${gift.title}: ${gift.body||'A special Christmas idea chosen for you.'}`:`🎄 ${defaults[Math.floor(Math.random()*defaults.length)]}`;
 const imageBox=document.getElementById('giftRevealImage');
 if(imageBox){imageBox.innerHTML='';if(gift&&gift.imageUrl){try{const url=new URL(gift.imageUrl,location.href);if(url.protocol==='https:'){const img=document.createElement('img');img.src=url.href;img.alt=gift.title||'Christmas gift idea';imageBox.append(img)}}catch(_){}}}
 giftBox.classList.remove('burst');void giftBox.offsetWidth;giftBox.classList.add('burst');fireworks();sfx('win');
});

// Three fully playable arcade games.
const miniModal=document.getElementById('miniGameModal'),stage=document.getElementById('miniGameStage'),title=document.getElementById('miniGameTitle'),help=document.getElementById('miniGameHelp'),feedback=document.getElementById('miniGameFeedback');let activeGame='',catchScore=0,catchTimer=null,catchSpawnTimer=null,quizAdvanceTimer=null,firstCard=null,locked=false,matches=0,matchMoves=0,quizStep=0,quizScore=0;
const quiz=[{q:'Which plant is traditionally hung for a Christmas kiss?',a:['Mistletoe','Pineapple','Basil'],c:0},{q:'What is often placed at the top of a Christmas tree?',a:['A star or angel','A shoe','A cup'],c:0},{q:'Which reindeer is famous for a red nose?',a:['Dasher','Rudolph','Comet'],c:1},{q:'Which month is Christmas Day in?',a:['November','December','January'],c:1},{q:'What is often placed inside a Christmas stocking?',a:['Small gifts','Sand','Water'],c:0},{q:'Which decoration is often hung on a front door?',a:['A wreath','A frying pan','A school bag'],c:0},{q:'What do people traditionally sing together?',a:['Carols','Weather reports','Shopping lists'],c:0},{q:'Which colour is commonly paired with red at Christmas?',a:['Green','Grey','Purple'],c:0}];
function openMini(game){activeGame=game;setGameModalState(true);clearTimeout(quizAdvanceTimer);clearInterval(catchTimer);clearInterval(catchSpawnTimer);miniModal.classList.add('open');miniModal.setAttribute('aria-hidden','false');if(game==='catch')startCatch();if(game==='match')startMatch();if(game==='quiz')startQuiz()}
function closeMini(){miniModal.classList.remove('open');miniModal.setAttribute('aria-hidden','true');setGameModalState(false);clearInterval(catchTimer);clearInterval(catchSpawnTimer);clearTimeout(quizAdvanceTimer);catchTimer=null;catchSpawnTimer=null;quizAdvanceTimer=null}
document.querySelectorAll('[data-game]').forEach(b=>b.addEventListener('click',()=>openMini(b.dataset.game)));document.getElementById('closeMiniGame').addEventListener('click',closeMini);miniModal.addEventListener('click',e=>{if(e.target===miniModal)closeMini()});document.getElementById('miniGameRestart').addEventListener('click',()=>openMini(activeGame));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&miniModal.classList.contains('open'))closeMini()});
function startCatch(){
 stage.classList.remove('match-stage');
 title.textContent='🎁 Catch the Gifts';
 help.textContent='Tap the gifts as they fall from Santa’s sleigh. Catch gold presents for points and avoid coal!';
 catchScore=0;let time=20;
 stage.innerHTML=`<div class="catch-game-wrap"><div class="catch-stats"><strong>Score <span id="catchScore">0</span></strong><strong>Time <span id="catchTime">20</span>s</strong><strong>Best <span id="catchBest">0</span></strong></div><div id="catchField" class="catch-field" aria-label="Falling Christmas gifts game"><div class="catch-sky">🎅 🛷 ✨</div></div></div>`;
 feedback.textContent='Ready, set, catch!';
 const field=document.getElementById('catchField');
 const bestKey='bvBestCatch';document.getElementById('catchBest').textContent=localStorage.getItem(bestKey)||'0';
 function spawn(){if(time<=0||!field.isConnected)return;const good=Math.random()>.2;const item=document.createElement('button');item.className='falling-gift '+(good?'good-gift':'coal-gift');item.textContent=good?(Math.random()>.5?'🎁':'⭐'):'🪨';item.style.left=(6+Math.random()*84)+'%';item.setAttribute('aria-label',good?'Catch the present':'Avoid coal');let collected=false;item.addEventListener('click',()=>{if(collected||time<=0)return;collected=true;if(good){catchScore+=1;sfx('tap');item.textContent='✨'}else{catchScore=Math.max(0,catchScore-2);sfx('lose');item.textContent='💨'}document.getElementById('catchScore').textContent=catchScore;item.classList.add('caught');setTimeout(()=>item.remove(),160)});field.append(item);setTimeout(()=>item.remove(),2500)}
 spawn();catchSpawnTimer=setInterval(spawn,560);
 catchTimer=setInterval(()=>{time--;const timeEl=document.getElementById('catchTime');if(timeEl)timeEl.textContent=time;if(time<=0){clearInterval(catchTimer);clearInterval(catchSpawnTimer);const best=Number(localStorage.getItem(bestKey)||0);if(catchScore>best)localStorage.setItem(bestKey,String(catchScore));updateGameRecords();const won=catchScore>=12;feedback.textContent=won?`🏆 CHRISTMAS CHAMPION! You caught ${catchScore} gifts!`:`✨ You caught ${catchScore} gifts. Try again to beat your best!`;if(won){fireworks();sfx('win')}else sfx('lose');}},1000);
}
function startMatch(){
 stage.classList.add('match-stage');
 title.textContent='🧠 Festive Match';help.textContent='Meet Santa’s helpers. Find all four matching pairs using as few turns as possible.';
 const icons=['🎄','🎁','⭐','🔔'];let deck=[...icons,...icons].sort(()=>Math.random()-.5);firstCard=null;locked=false;matches=0;matchMoves=0;
 stage.innerHTML=`<div class="match-hud">Turns: <b id="matchMoves">0</b> · Pairs: <b id="matchPairs">0/4</b> · Best: <b id="matchBest">${localStorage.getItem('bvBestMatch')||'—'}</b></div>`;
 deck.forEach((icon,i)=>{let b=document.createElement('button');b.className='memory-card';b.textContent='❄️';b.dataset.icon=icon;b.dataset.index=i;b.onclick=()=>{
  if(locked||b.classList.contains('flipped')||b.classList.contains('matched'))return;
  b.textContent=icon;b.classList.add('flipped');if(!firstCard){firstCard=b;return}
  locked=true;matchMoves++;document.getElementById('matchMoves').textContent=matchMoves;
  if(firstCard.dataset.icon===icon){firstCard.classList.add('matched');b.classList.add('matched');matches++;firstCard=null;locked=false;document.getElementById('matchPairs').textContent=matches+'/4';sfx('tap');
   if(matches===4){const oldBest=Number(localStorage.getItem('bvBestMatch')||999);if(matchMoves<oldBest)localStorage.setItem('bvBestMatch',String(matchMoves));const best=localStorage.getItem('bvBestMatch');document.getElementById('matchBest').textContent=best;updateGameRecords();feedback.textContent=`🏆 PERFECT MEMORY! All pairs in ${matchMoves} turns. Best: ${best}.`;fireworks();sfx('win')}
  }else{let prev=firstCard;firstCard=null;setTimeout(()=>{prev.textContent='❄️';b.textContent='❄️';prev.classList.remove('flipped');b.classList.remove('flipped');locked=false},750)}
 };stage.append(b)});feedback.textContent='Find the matching Christmas symbols!';
}
function startQuiz(){stage.classList.remove('match-stage');title.textContent='🎄 Christmas Quiz';quizStep=0;quizScore=0;showQuestion()}
function showQuestion(){let item=quiz[quizStep];if(!item){const oldBest=Number(localStorage.getItem('bvBestQuiz')||0);if(quizScore>oldBest)localStorage.setItem('bvBestQuiz',String(quizScore));updateGameRecords();const best=localStorage.getItem('bvBestQuiz');const won=quizScore>=6;stage.innerHTML=`<div class="game-result-character">${won?'🏆🎅🎉':'🎄✨'}</div><h3>${quizScore}/8 correct</h3><p>Personal best: ${best}/8</p><p>${quizScore===8?'Perfect score! You are a Christmas star!':won?'Excellent work, Christmas champion!':'Well played! Try again to beat your score.'}</p>`;feedback.textContent=won?'CONGRATULATIONS, QUIZ CHAMPION!':'Keep the Christmas spirit going!';if(won){fireworks();sfx('win')}else sfx('lose');return}help.textContent=`Question ${quizStep+1} of 8 — ${item.q}`;stage.innerHTML='';item.a.forEach((answer,i)=>{let b=document.createElement('button');b.className='quiz-choice';b.textContent=answer;b.onclick=()=>{[...stage.querySelectorAll('button')].forEach(x=>x.disabled=true);if(i===item.c){quizScore++;feedback.textContent='Correct! 🎉';sfx('tap')}else{feedback.textContent=`Not quite! The answer is ${item.a[item.c]}.`;sfx('lose')}quizAdvanceTimer=setTimeout(()=>{if(miniModal.classList.contains('open')){quizStep++;showQuestion()}},950)};stage.append(b)});feedback.textContent=`Your score: ${quizScore}`}

// Upgrade penalty shootout with goal/save animation and a final result.



// Experience cards all open the Christmas Day unwrap moment.
document.querySelectorAll('[data-open-surprise]').forEach(link=>link.addEventListener('click',e=>{
 e.preventDefault();document.getElementById('christmas-day-surprise').scrollIntoView({behavior:'smooth',block:'center'});
 setTimeout(()=>giftBtn.click(),450);
}));

// Public Firebase publishing and visitor wish wall are handled by public-content.js.

const shareBtn=document.getElementById('shareChristmas');
if(shareBtn)shareBtn.addEventListener('click',async()=>{const data={title:'Bongo Vibes Christmas Presents',text:'Explore Christmas surprises, games, stories and music with Bongo Vibes Blog.',url:location.href};try{if(navigator.share)await navigator.share(data);else if(navigator.clipboard){await navigator.clipboard.writeText(location.href);shareBtn.textContent='Link copied ✓'}else{shareBtn.textContent='Copy this page URL from your browser'} }catch(error){if(error.name!=='AbortError')shareBtn.textContent='Share is not available in this browser'}});
