export const WIDTH=960, HEIGHT=440;
export const CONFIG=Object.freeze({moveSpeed:260,jumpSpeed:480,gravity:1050});
const p=(x,y,w,h=18)=>({x,y,w,h});
const k=(x,y)=>p(x,y,24,24);
export const levels=[
{name:'버려진 지하감옥',theme:['#151524','#514963','#aa91b3','#ffad51'],spawn:{x:36,y:348},platforms:[p(0,390,240,50),p(320,390,640,50),p(150,315,125),p(310,245,140),p(490,315,140)],spikes:[p(240,390,80,50),p(690,374,75,16)],keys:[k(370,205)],exit:p(882,326,48,64),enemies:[]},
{name:'수정 동굴',theme:['#17112d','#49416d','#a78bdd','#9b79ff'],spawn:{x:36,y:348},platforms:[p(0,390,205,50),p(295,390,665,50),p(135,315,100),p(300,245,125),p(470,315,115),p(645,245,135)],moving:[{...p(390,300,95),amplitude:40,period:3}],spikes:[p(205,390,90,50),p(795,374,65,16)],keys:[k(350,205),k(700,205)],exit:p(882,326,48,64),enemies:[{...p(500,368,32,22),amplitude:55,period:3}]},
{name:'용암의 신전',theme:['#251318','#69434c','#d99a77','#ff7040'],spawn:{x:36,y:348},platforms:[p(0,390,180,50),p(270,390,275,50),p(635,390,325,50),p(110,315,105),p(265,245,120),p(440,315,110),p(610,245,110),p(785,315,95)],moving:[{...p(535,310,90),amplitude:30,period:3}],spikes:[p(180,390,90,50),p(545,390,90,50),p(730,374,55,16)],keys:[k(310,205),k(650,205),k(825,275)],exit:p(900,326,48,64),enemies:[{...p(390,368,32,22),amplitude:55,period:2.8}]}
];
