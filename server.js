// SECRET HOUSE - VRAI SERVEUR PROTEGE
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
app.use(express.static('.'));
app.get('/', (req,res)=>res.sendFile(__dirname + '/Index.html'));
app.use(express.json());
const rooms = {};
const patrons = {};
const CODE_MAITRE = 'LAKA-MAITRE-2026';
function genCode(prefix){ return prefix + '-' + Math.random().toString(36).substring(2,6).toUpperCase(); }
const MISSIONS = require('./missions.json');
io.on('connection', (socket)=>{
  socket.on('creer-salle', (data, cb)=>{
    if(!data || data.maitre !== CODE_MAITRE){ return cb({error:'CODE MAITRE INCORRECT - Seul le vrai Patron peut creer une salle.'}); }
    const codeSalle = genCode('HOUSE');
    const codePatron = genCode('PATRON');
    rooms[codeSalle] = { joueurs:[], etat:'lobby', missionsDistribuees:[], gains:{euros:0, videos:0, achats:[]} };
    patrons[codePatron] = { codeSalle, totalGagneEuros:0, videosTotal:0, achats:[] };
    socket.join(codeSalle);
    cb({codeSalle, codePatron});
  });
  socket.on('rejoindre-joueur', (data, cb)=>{
    const room = rooms[data.codeSalle];
    if(!room) return cb({error:'Salle introuvable'});
    if(room.joueurs.length >= 12) return cb({error:'Salle pleine (12 max)'});
    const joueur = { id:socket.id, pseudo:data.pseudo, coins:100, xp:0, secret:'Secret '+(room.joueurs.length+1), mission:null, enVie:true, videos:0, achats:[] };
    room.joueurs.push(joueur);
    socket.join(data.codeSalle);
    io.to(data.codeSalle).emit('joueurs-update', room.joueurs);
    io.to(data.codeSalle).emit('voix', { texte:'Bienvenue '+data.pseudo+' dans la Maison. Vous etes '+room.joueurs.length+' habitants.' });
    if(room.joueurs.length >= 8 && room.etat==='lobby'){
      room.etat='en-cours';
      io.to(data.codeSalle).emit('voix', { texte:'Vous etes 8. La Voix lance la partie.' });
      distribuerMission(data.codeSalle);
    }
    cb({ok:true, joueur});
  });
  socket.on('rejoindre-patron', (data, cb)=>{
    const p = patrons[data.codePatron];
    if(!p) return cb({error:'Code patron invalide'});
    socket.join(p.codeSalle);
    const room = rooms[p.codeSalle];
    cb({ok:true, codeSalle:p.codeSalle, joueurs:room.joueurs, gains:room.gains});
  });
  socket.on('acheter-coins', (data)=>{
    const room = rooms[data.codeSalle];
    if(!room) return;
    room.gains.euros += data.euros;
    room.gains.achats.push({pseudo:data.pseudo, pack:data.pack, euros:data.euros, date:new Date()});
    io.to(data.codeSalle).emit('patron-gains', room.gains);
  });
  socket.on('video-regardee', (data)=>{
    const room = rooms[data.codeSalle];
    if(!room) return;
    room.gains.videos += 1;
    room.gains.euros += 0.02;
    const j = room.joueurs.find(x=>x.pseudo===data.pseudo);
    if(j){ j.videos+=1; j.coins+=20; }
    io.to(data.codeSalle).emit('patron-gains', room.gains);
    io.to(data.codeSalle).emit('joueurs-update', room.joueurs);
  });
  socket.on('patron-action', (data)=>{
    const p = patrons[data.codePatron];
    if(!p) return;
    const room = rooms[p.codeSalle];
    if(data.action==='bannir'){ room.joueurs = room.joueurs.filter(j=>j.pseudo!==data.pseudo); io.to(p.codeSalle).emit('joueurs-update', room.joueurs); }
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
function distribuerMission(codeSalle){
  const room = rooms[codeSalle];
  if(!room) return;
  const dispo = MISSIONS.filter(m=>!room.missionsDistribuees.includes(m.id));
  const mission = dispo[Math.floor(Math.random()*dispo.length)] || MISSIONS[0];
  room.missionsDistribuees.push(mission.id);
  room.missionEnCours = mission;
  io.to(codeSalle).emit('nouvelle-mission', mission);
  io.to(codeSalle).emit('voix', { texte:'Nouvelle mission de La Voix : '+mission.titre+'. '+mission.description });
  io.to(codeSalle).emit('patron-missions', { mission, distribuees: room.missionsDistribuees.length });
}
const PORT = process.env.PORT || 3000;
server.listen(PORT, ()=> console.log('SECRET HOUSE serveur sur port '+PORT));
