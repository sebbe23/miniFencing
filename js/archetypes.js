/* ============================================================
   === ARCHETIPI IA ===  pesi come tabella-funzione + tell
   bias = scostamento statistiche · tellMul = frequenza tell
   adaptMul/noiseMul = lettura dei pattern / casualità
   ============================================================ */
export const ARCH = {
  agg:{ id:'agg', nome:"L'Aggressivo", arma:'sciabola', tellActs:['AT','SF'],
    tell:'twitch', bias:{vel:2},
    stile:'Apre col ferro in avanti: attacchi e marce il 70% dei tempi.',
    debole:'Parata-risposta e arretramenti: fallo affondare a vuoto.',
    pal:{suit:'#b8403a',trim:'#e8a13c',mask:'#d8d4c4'},
    base:(c)=>({AT:5+(c.dist<=2?2:0), FA:1.4, PR:0.9+(c.heAttacks?2.4:0), CT:0.5, PF:1.0, RM:c.iMissed?3:0.6,
                SF:c.dist>=3?5:2.2, SB:0.4, BR:c.myPress>72?2:0})},
  att:{ id:'att', nome:"L'Attendista", arma:'spada', tellActs:['CT'],
    tell:'crouch', bias:{rif:1,con:1},
    stile:'Arretra, aspetta, e punisce le azioni composte col controtempo.',
    debole:'Consumagli la pedana e sorprendilo con attacchi semplici.',
    pal:{suit:'#3a6b52',trim:'#cfd8cf',mask:'#cfd0c0'},
    base:(c)=>({AT:c.pisteLow?3.2:1.1, FA:0.5, PR:2.0, CT:3.4+(c.heFeints?2.5:0), PF:1.0,
                RM:c.iMissed?1.6:0.3, SF:c.dist>=4?2.4:(c.pisteLow?2.6:0.8),
                SB:c.pisteLow?0.3:3.8, BR:c.myPress>72?2:0})},
  fin:{ id:'fin', nome:'Il Fintatore', arma:'fioretto', tellActs:['FA'],
    tell:'waggle', bias:{tec:2},
    stile:'Catene di finte e passi per rubarti la priorità.',
    debole:'Controtempo e presa di ferro spengono le sue finte.',
    pal:{suit:'#4956a8',trim:'#d9a441',mask:'#dcd8c8'},
    base:(c)=>({AT:1.6, FA:c.dist<=2?(c.heAttacks?1.2:5):0, PR:2.0+(c.heAttacks?2.8:0), CT:0.8, PF:1.4+(c.heAttacks?2.0:0),
                RM:c.iMissed?1.8:0.4, SF:c.prio!==1?2.6:1.4, SB:1.0, BR:c.myPress>72?2:0})},
  man:{ id:'man', nome:'Il Mancino', arma:'fioretto', tellActs:['FA','RM'],
    tell:'waggle', bias:{tec:1,vel:1}, tellMul:0.55,
    stile:'Guardia invertita, linee inconsuete: finte e rimesse da angoli che non ti aspetti. Quasi mai si tradisce.',
    debole:'Il controtempo non guarda gli angoli: colpiscilo nel tempo della sua finta.',
    pal:{suit:'#6b8f3a',trim:'#2f2f3a',mask:'#dcd8c8'},
    base:(c)=>({AT:1.8, FA:c.dist<=2?4.2:0, PR:1.4, CT:1.0, PF:0.8,
                RM:c.iMissed?4.5:0.8, SF:c.prio!==1?2.4:1.2, SB:1.2, BR:c.myPress>72?2:0})},
  mur:{ id:'mur', nome:'Il Muro', arma:'spada', tellActs:['PR'],
    tell:'crouch', bias:{con:2,rif:1},
    stile:'Non attacca quasi mai: chiude ogni linea e ti sfianca contro le sue parate, doppiando ai punti.',
    debole:'La presa di ferro apre la sua difesa; portalo a fondo pedana, dove è costretto ad attaccare.',
    pal:{suit:'#4a4f66',trim:'#9aa0c0',mask:'#cfd0c0'},
    base:(c)=>({AT:c.pisteLow?3.5:0.7, FA:0.4, PR:4.2, CT:1.8, PF:1.2,
                RM:c.iMissed?1.2:0.2, SF:c.dist>=4?2.2:0.6, SB:c.pisteLow?0.4:3.2, BR:c.myPress>72?2.5:0})},
  cam:{ id:'cam', nome:'Il Campione', arma:'fioretto', tellActs:['AT','FA','CT'],
    tell:'twitch', bias:{vel:1,tec:1,rif:1,con:1}, adaptMul:2.5, noiseMul:0.25, tellMul:0.35,
    stile:'Il numero uno del circuito élite. Non ha schemi suoi: legge i tuoi e cambia ritmo a ogni tempo.',
    debole:'Nessuna, se non la tua costanza: varia sempre e gioca i tempi che ha già subito.',
    pal:{suit:'#caa53a',trim:'#2f2f3a',mask:'#e8e4d8'},
    base:(c)=>({AT:2.4+(c.dist<=2?1.4:0), FA:c.dist<=2?2.6:0.4, PR:1.8+(c.heAttacks?2.2:0),
                CT:1.2+(c.heFeints?2.6:0), PF:1.4+(c.heFeints?1.2:0),
                RM:c.iMissed?2.6:0.4, SF:c.dist>=3?3.4:1.6, SB:c.pisteLow?0.5:1.6, BR:c.myPress>65?2.5:0})},
  vet:{ id:'vet', nome:'Il Veterano', arma:'sciabola', tellActs:['CT','PR'],
    tell:'crouch', bias:{rif:2,con:1}, adaptMul:2, noiseMul:0.3, tellMul:0.7,
    stile:'Ha visto ogni schema: dopo pochi tempi legge le tue abitudini e non regala nulla.',
    debole:'Non avere schema: se cambi sempre, non ha nulla da leggere.',
    pal:{suit:'#8a7350',trim:'#d9a441',mask:'#c8c4b4'},
    base:(c)=>({AT:2.6+(c.dist<=2?1:0), FA:1.8, PR:2.0+(c.heAttacks?1.5:0), CT:1.4+(c.heFeints?2:0), PF:1.2,
                RM:c.iMissed?2:0.4, SF:c.dist>=3?3:1.4, SB:1.6, BR:c.myPress>60?2.5:0})}
};
// rosa di nomi e palette alternative per round/tornei
export const OPP_NAMES = {
  agg:['Brando Ferri','K. Aslanov','Rocco Lama'],
  att:['Elsa Varga','M. Okonkwo','Greta Stahl'],
  fin:['Yusuke Hana','C. Beaumont','Nino Velluti'],
  man:['Ivo Mancin','L. Fairbairn','Sasha Reyes'],
  mur:['Dario Muro','A. Björnsson','Tessa Kranj'],
  vet:['Franco Vecchi','H. Yamamoto','Vera Duval'],
  cam:['Aurelio Re','D. Volkov','Mira Sole']
};
export const OPP_PALS = [
  null,
  {suit:'#7a3ab0',trim:'#e8d13c',mask:'#d8d4c4'},
  {suit:'#2f2f3a',trim:'#c0c4d8',mask:'#b8b4a4'}
];
