// SECRET HOUSE - VRAI SERVEUR
const 【entity-express¦canonical_name=express】 = require('【entity-express¦canonical_name=express】');
const http = require('http');
const { Server } = require('socket.io');
const app = 【entity-express¦canonical_name=express】();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
app.use(【entity-express¦canonical_name=express】.static('.'));
app.get('/', (req,res)=>res.sendFile(__dirname + '/Index.html'));
app.use(【entity-express¦canonical_name=express】.json());
const MAITRE = 'LAKA-MAITRE-2026';
const rooms = {};
const patrons = {};
function genCode(prefix){ return prefix + '-' + Math.random().toString(36).substring(2,6).toUpperCase(); }
let MISSIONS = [];
try{ MISSIONS = require('./missions.json'); }catch(e){ MISSIONS = [{id:1,titre:'Mission 1',description:'Presente-toi en 1 phrase.'}]; }
const SECRETS = ['Tu as deja triche a un jeu','Tu as peur du noir','Tu as un crush secret dans la Maison','Tu as deja menti pour gagner','Tu as un talent cache','Tu ne sais pas nager','Tu as deja pleure devant un film','Tu as un surnom honteux','Tu as deja vole un bonbon','Tu as peur des araignees','Tu as deja reve de gagner Secret House','Tu as un secret que personne ne connait'];
function creerMaison(code){
  rooms[code] = { joueurs:[], etat:'lobby', missionsDistribuees:[], gains:{euros:0, videos:0, achats:[]}, votes:{}, timer:null };
  return rooms[code];
}
creerMaison('HOUSE-PUBLIC');
function distribuerMission(codeSalle){
  const room = rooms[codeSalle];
  if(!room) return;
  const dispo = MISSIONS.filter(m=>!room.missionsDistribuees.includes(m.id));
  const mission = dispo[Math.floor(Math.random()*dispo.length)] || MISSIONS[0];
  room.missionsDistribuees.push(mission.id);
  room.missionEnCours = mission;
  io.to(codeSalle).emit('nouvelle-mission', mission);
  io.to(codeSalle).emit('voix', { texte:'Nouvelle mission de La Voix : '+mission.titre+'. '+mission.description });
}
function terminerPartie(codeSalle){
  const room = rooms[codeSalle];
  if(!room || room.etat==='terminee') return;
  room.etat='terminee';
  if(room.timer) clearTimeout(room.timer);
  const vivants = room.joueurs.filter(j=>j.enVie);
  vivants.sort((a,b)=>b.coins - a.coins);
  const gagnant = vivants[0];
  if(gagnant){
    io.to(codeSalle).emit('voix', { texte:'TEMPS ECOULE - 30 minutes terminees ! GAGNANT : '+gagnant.pseudo+' avec '+gagnant.coins+' coins ! Bravo !' });
    io.to(codeSalle).emit('partie-terminee', {gagnant: gagnant.pseudo, coins: gagnant.coins});
  }
}
io.on('connection', (socket)=>{
  socket.on('creer-salle', (data, cb)=>{
    if(!data || data.maitre !== MAITRE) return cb({error:'Code Maitre invalide - Seul le vrai Patron peut creer une salle'});
    const codeSalle = genCode('HOUSE');
    const codePatron = genCode('PATRON');
    creerMaison(codeSalle);
    patrons[codePatron] = { codeSalle, totalGagneEuros:0, videosTotal:0, achats:[] };
    socket.join(codeSalle);
    cb({codeSalle, codePatron});
  });
  socket.on('rejoindre-joueur', (data, cb)=>{
    let codeSalle = data.codeSalle;
    let room = rooms[codeSalle];
    if(!room) return cb({error:'Salle introuvable'});
    if(room.etat==='en-cours' || room.etat==='terminee'){
      if(codeSalle==='HOUSE-PUBLIC'){
        const nouveau = genCode('HOUSE');
        creerMaison(nouveau);
        return cb({error:'Nouvelle Maison', nouvelleMaison:true, codeSalle:nouveau});
      }
      return cb({error:'Cette partie a deja commence'});
    }
    if(room.joueurs.length >= 12) return cb({error:'Salle pleine (12 max)'});
    const secret = SECRETS[Math.floor(Math.random()*SECRETS.length)];
    const joueur = { id:socket.id, pseudo:data.pseudo, coins:100, xp:0, secret:secret, mission:null, enVie:true, videos:0, achats:[] };
    room.joueurs.push(joueur);
    socket.join(codeSalle);
    socket.emit('ton-secret', {secret: secret});
    io.to(codeSalle).emit('joueurs-update', room.joueurs);
    io.to(codeSalle).emit('voix', { texte:'Bienvenue '+data.pseudo+' dans la Maison. Vous etes '+room.joueurs.length+' habitants.' });
    if(room.joueurs.length >= 8 && room.etat==='lobby'){
      room.etat='en-cours';
      io.to(codeSalle).emit('voix', { texte:'Vous etes 8. La Voix lance la partie. Duree : 30 minutes.' });
      io.to(codeSalle).emit('partie-duree', {duree:30});
      distribuerMission(codeSalle);
      room.timer = setTimeout(()=>terminerPartie(codeSalle), 30*60*1000);
    }
    cb({ok:true, codeSalle:codeSalle, joueur});
  });
  socket.on('rejoindre-patron', (data, cb)=>{
    const p = patrons[data.codePatron];
    if(!p) return cb({error:'Code patron invalide'});
    socket.join(p.codeSalle);
    const room = rooms[p.codeSalle];
    cb({ok:true, codeSalle:p.codeSalle, joueurs:room.joueurs, gains:room.gains});
  });
  socket.on('chat-message', (data)=>{
    io.to(data.codeSalle).emit('chat-message', {pseudo:data.pseudo, texte:data.texte});
  });
  socket.on('voice-signal', (data)=>{
    if(data.signal && data.signal.to){ socket.to(data.signal.to).emit('voice-signal', {from:socket.id, signal:data.signal}); }
    if(data.signal && data.signal.type==='hello'){ socket.broadcast.emit('voice-signal', {from:socket.id, signal:data.signal}); }
  });
  socket.on('mission-faite', (data)=>{
    const room = rooms[data.codeSalle]; if(!room) return;
    const j = room.joueurs.find(x=>x.pseudo===data.pseudo);
    if(j){ j.coins+=20; j.xp+=10; }
    io.to(data.codeSalle).emit('joueurs-update', room.joueurs);
    io.to(data.codeSalle).emit('voix', {texte:'La Voix : '+data.pseudo+' a reussi sa mission. +20 coins.'});
    distribuerMission(data.codeSalle);
  });
  socket.on('mission-ratee', (data)=>{
    const room = rooms[data.codeSalle]; if(!room) return;
    const j = room.joueurs.find(x=>x.pseudo===data.pseudo);
    if(j){ j.coins=Math.max(0,j.coins-20); }
    io.to(data.codeSalle).emit('joueurs-update', room.joueurs);
    io.to(data.codeSalle).emit('voix', {texte:'La Voix : '+data.pseudo+' a rate sa mission. -20 coins.'});
  });
  socket.on('voter-elimination', (data)=>{
    const room = rooms[data.codeSalle]; if(!room) return;
    room.votes[data.votant]=data.cible;
    io.to(data.codeSalle).emit('voix', {texte:'Vote recu pour eliminer '+data.cible+'.'});
    const nbVotes = Object.keys(room.votes).length;
    const vivants = room.joueurs.filter(j=>j.enVie).length;
    if(nbVotes >= vivants && vivants>0){
      let counts={}; for(const v in room.votes){ counts[room.votes[v]]=(counts[room.votes[v]]||0)+1; }
      let max=0, elimine='';
      for(const c in counts){ if(counts[c]>max){ max=counts[c]; elimine=c; } }
      const j = room.joueurs.find(x=>x.pseudo===elimine);
      if(j) j.enVie=false;
      io.to(data.codeSalle).emit('joueur-elimine', {pseudo:elimine});
      io.to(data.codeSalle).emit('voix', {texte:'La Voix a decide : '+elimine+' est ELIMINE !'});
      room.votes={};
      io.to(data.codeSalle).emit('joueurs-update', room.joueurs);
    }
  });
  socket.on('acheter-coins', (data)=>{
    const room = rooms[data.codeSalle]; if(!room) return;
    room.gains.euros += data.euros;
    room.gains.achats.push({pseudo:data.pseudo, pack:data.pack, euros:data.euros, date:new Date()});
    io.to(data.codeSalle).emit('patron-gains', room.gains);
  });
  socket.on('video-regardee', (data)=>{
    const room = rooms[data.codeSalle]; if(!room) return;
    room.gains.videos += 1; room.gains.euros += 0.02;
    const j = room.joueurs.find(x=>x.pseudo===data.pseudo);
    if(j){ j.videos+=1; j.coins+=20; }
    io.to(data.codeSalle).emit('patron-gains', room.gains);
    io.to(data.codeSalle).emit('joueurs-update', room.joueurs);
  });
  socket.on('patron-action', (data)=>{
    const p = patrons[data.codePatron]; if(!p) return;
    const room = rooms[p.codeSalle]; if(!room) return;
    if(data.action==='bannir'){ room.joueurs = room.joueurs.filter(j=>j.pseudo!==data.pseudo); io.to(p.codeSalle).emit('joueurs-update', room.joueurs); io.to(p.codeSalle).emit('voix',{texte:'Le Patron a banni '+data.pseudo}); }
    if(data.action==='pause'){ room.etat='pause'; io.to(p.codeSalle).emit('voix',{texte:'La Voix met le jeu en pause sur ordre du Patron.'}); }
    if(data.action==='reprendre'){ room.etat='en-cours'; distribuerMission(p.codeSalle); }
  });
  socket.on('disconnect', ()=>{
    for(const code in rooms){
      rooms[code].joueurs = rooms[code].joueurs.filter(j=>j.id!==socket.id);
      io.to(code).emit('joueurs-update', rooms[code].joueurs);
    }
  });
});
const PORT = process.env.PORT || 3000;
server.listen(PORT, ()=> console.log('SECRET HOUSE serveur sur port '+PORT));
