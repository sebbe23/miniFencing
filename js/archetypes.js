/* ============================================================
   === ARCHETIPI IA ===  pesi come tabella-funzione + tell
   bias = scostamento statistiche · tellMul = frequenza tell
   adaptMul/noiseMul = lettura dei pattern / casualità
   nome/stile/debole: localizzati via getter (js/i18n/)
   ============================================================ */
import { t } from './i18n/index.js';

export const ARCH = {
  agg:{ id:'agg', arma:'sciabola', tellActs:['AT','SF'],
    tell:'twitch', bias:{vel:2}, adapt:{alpha:0.20,decay:0.88,depth:0},
    pal:{suit:'#b8403a',trim:'#e8a13c',mask:'#d8d4c4'},
    base:(c)=>({AT:5+(c.dist<=2?2:0), FA:1.4, PR:0.9+(c.heAttacks?2.4:0), CT:0.5, PF:1.0, RM:c.iMissed?3:0.6,
                SF:c.dist>=3?5:2.2, SB:0.4, BR:c.myPress>72?2:0})},
  att:{ id:'att', arma:'spada', tellActs:['CT'],
    tell:'crouch', bias:{rif:1,con:1}, adapt:{alpha:0.28,decay:0.90,depth:1},
    pal:{suit:'#3a6b52',trim:'#cfd8cf',mask:'#cfd0c0'},
    base:(c)=>({AT:c.pisteLow?3.2:1.1, FA:0.5, PR:2.0, CT:3.4+(c.heFeints?2.5:0), PF:1.0,
                RM:c.iMissed?1.6:0.3, SF:c.dist>=4?2.4:(c.pisteLow?2.6:0.8),
                SB:c.pisteLow?0.3:3.8, BR:c.myPress>72?2:0})},
  fin:{ id:'fin', arma:'fioretto', tellActs:['FA'],
    tell:'waggle', bias:{tec:2}, adapt:{alpha:0.22,decay:0.88,depth:0},
    pal:{suit:'#4956a8',trim:'#d9a441',mask:'#dcd8c8'},
    base:(c)=>({AT:1.6, FA:c.dist<=2?(c.heAttacks?1.2:5):0, PR:2.0+(c.heAttacks?2.8:0), CT:0.8, PF:1.4+(c.heAttacks?2.0:0),
                RM:c.iMissed?1.8:0.4, SF:c.prio!==1?2.6:1.4, SB:1.0, BR:c.myPress>72?2:0})},
  man:{ id:'man', arma:'fioretto', tellActs:['FA','RM'],
    tell:'waggle', bias:{tec:1,vel:1}, tellMul:0.55, adapt:{alpha:0.24,decay:0.88,depth:0},
    pal:{suit:'#6b8f3a',trim:'#2f2f3a',mask:'#dcd8c8'},
    base:(c)=>({AT:1.8, FA:c.dist<=2?4.2:0, PR:1.4, CT:1.0, PF:0.8,
                RM:c.iMissed?4.5:0.8, SF:c.prio!==1?2.4:1.2, SB:1.2, BR:c.myPress>72?2:0})},
  mur:{ id:'mur', arma:'spada', tellActs:['PR'],
    tell:'crouch', bias:{con:2,rif:1}, adapt:{alpha:0.30,decay:0.92,depth:1},
    pal:{suit:'#4a4f66',trim:'#9aa0c0',mask:'#cfd0c0'},
    base:(c)=>({AT:c.pisteLow?3.5:0.7, FA:0.4, PR:4.2, CT:1.8, PF:1.2,
                RM:c.iMissed?1.2:0.2, SF:c.dist>=4?2.2:0.6, SB:c.pisteLow?0.4:3.2, BR:c.myPress>72?2.5:0})},
  cam:{ id:'cam', arma:'fioretto', tellActs:['AT','FA','CT'],
    tell:'twitch', bias:{vel:1,tec:1,rif:1,con:1}, adaptMul:2.5, noiseMul:0.25, tellMul:0.35,
    adapt:{alpha:0.62,decay:0.93,depth:1,mixup:0.18,carry:true},
    pal:{suit:'#caa53a',trim:'#2f2f3a',mask:'#e8e4d8'},
    base:(c)=>({AT:2.4+(c.dist<=2?1.4:0), FA:c.dist<=2?2.6:0.4, PR:1.8+(c.heAttacks?2.2:0),
                CT:1.2+(c.heFeints?2.6:0), PF:1.4+(c.heFeints?1.2:0),
                RM:c.iMissed?2.6:0.4, SF:c.dist>=3?3.4:1.6, SB:c.pisteLow?0.5:1.6, BR:c.myPress>65?2.5:0})},
  vet:{ id:'vet', arma:'sciabola', tellActs:['CT','PR'],
    tell:'crouch', bias:{rif:2,con:1}, adaptMul:2, noiseMul:0.3, tellMul:0.7,
    adapt:{alpha:0.55,decay:0.96,depth:1,carry:true},
    pal:{suit:'#8a7350',trim:'#d9a441',mask:'#c8c4b4'},
    base:(c)=>({AT:2.6+(c.dist<=2?1:0), FA:1.8, PR:2.0+(c.heAttacks?1.5:0), CT:1.4+(c.heFeints?2:0), PF:1.2,
                RM:c.iMissed?2:0.4, SF:c.dist>=3?3:1.4, SB:1.6, BR:c.myPress>60?2.5:0})}
};
for(const id of Object.keys(ARCH)){
  Object.defineProperties(ARCH[id],{
    nome:  { get(){ return t('arch.'+id+'.nome'); } },
    stile: { get(){ return t('arch.'+id+'.stile'); } },
    debole:{ get(){ return t('arch.'+id+'.debole'); } }
  });
}
// rosa di nomi propri (non si traducono) e palette alternative per round/tornei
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
