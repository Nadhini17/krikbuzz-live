const express=require('express');
const http=require('http');
const {Server}=require('socket.io');
const app=express();
const server=http.createServer(app);
const io=new Server(server);
app.use(express.json());
app.use(express.static('public'));

let users={}, predictions=[], chat=[];
let match={id:'demo',team1:'India',team2:'Australia',score:0,wickets:0,balls:0,overs:'0.0',batsman:'Rohit',bowler:'Starc',feed:[],status:'Live'};
const outcomes=[0,1,1,2,4,6,0,1,'W',1,4,0];

function ball(){
  if(match.wickets>=10||match.balls>=120){match.status='Finished';return;}
  const r=outcomes[Math.floor(Math.random()*outcomes.length)];
  match.balls++;
  let text;
  if(r==='W'){match.wickets++;text=`Ball ${match.balls}: WICKET! ${match.batsman} out`;}
  else{match.score+=r;text=`Ball ${match.balls}: ${r} run(s) - ${match.batsman} vs ${match.bowler}`;}
  match.overs=Math.floor(match.balls/6)+'.'+(match.balls%6);
  match.feed.unshift(text);
  io.emit('ball',{match,text});
}
setInterval(ball,3000);

app.get('/api/match/demo',(req,res)=>res.json(match));
app.get('/api/leaderboard',(req,res)=>res.json(predictions));
app.post('/api/register',(req,res)=>{users[req.body.username]=req.body.password;res.json({ok:true});});
app.post('/api/login',(req,res)=>res.json({ok:users[req.body.username]===req.body.password}));
app.post('/api/predict',(req,res)=>{
  predictions.push({user:req.body.user,prediction:req.body.prediction,points:Math.floor(Math.random()*50)});
  predictions.sort((a,b)=>b.points-a.points);
  io.emit('leaderboard',predictions);res.json({ok:true});
});
app.post('/api/ask',(req,res)=>{
  const q=(req.body.question||'').toLowerCase();
  let a=`${match.team1} are ${match.score}/${match.wickets} in ${match.overs} overs.`;
  if(q.includes('win'))a+=` At this rate, ${match.team1} look strong if wickets stay.`;
  if(q.includes('score'))a=`Current score is ${match.score}/${match.wickets}.`;
  res.json({answer:a});
});

io.on('connection',s=>{
  s.emit('ball',{match,text:'Connected to live match'});
  s.on('chat',m=>{chat.push(m);io.emit('chat',m);});
});

const PORT=process.env.PORT||3000;
server.listen(PORT,()=>console.log('Krikbuzz Live running on port '+PORT));