SECRET HOUSE - VRAI SERVEUR - GUIDE DE MISE EN LIGNE (10-15 min, GRATUIT)

ETAPE 1 - Creer un compte gratuit sur Render.com (ou Railway.app)
- Va sur render.com > Sign Up avec Google
- New > Web Service > Connect ton GitHub ou Upload

ETAPE 2 - Mettre le code en ligne
Option simple sans code : sur Render, choisis "Deploy from GitHub", mets ce dossier secret-house-serveur.
Build Command : npm install
Start Command : npm start

ETAPE 3 - Recuperer ton lien reel
Render te donne un lien comme : https://secret-house-xxxx.onrender.com
C'EST CE LIEN que tu partageras aux joueurs. Tout le monde qui clique entre dans la VRAIE meme partie.

ETAPE 4 - Ce que fait ce serveur
- Cree les salles HOUSE-XXXX + code PATRON-XXXX
- 8 min / 12 max, sinon salle pleine
- La Voix distribue les missions (missions.json, 80+ missions)
- Le Patron voit en direct : joueurs, gains, videos, achats
- Coins et videos : chaque achat et chaque video augmente les gains du Patron
- Bannir / Pause / Reprendre

ETAPE 5 - Pour l'argent reel (apres)
- Stripe : brancher Stripe Connect pour les achats de Coins (le jeu est deja prevu pour ca)
- Videos : brancher Google AdMob / AdSense ou un reseau de pubs video. Pour l'instant chaque video compte +0.02 euros en estimation, a remplacer par ton vrai revenu pub.
- Ne mets JAMAIS ta cle secrete Stripe dans le code public.

FICHIERS :
- server.js = le serveur
- missions.json = a completer avec les 80+ missions de ton jeu (copie celles de l'app)
- public/ = mets ton fichier HTML du jeu dedans (index.html)

Pour tester en local sur ton telephone : npm install puis npm start, puis ouvre http://localhost:3000
