import {WIDTH,CONFIG} from './levels.js';
export function makePlayer(spawn){return {...spawn,w:28,h:42,vy:0,grounded:true,facing:1,walk:0,standing:null};}
export function overlap(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
export function jump(p){if(!p.grounded)return false;p.vy=-CONFIG.jumpSpeed;p.grounded=false;p.standing=null;return true;}
export function move(p,dir,dt,platforms){if(p.standing)p.x+=p.standing.dx||0;p.x=Math.max(0,Math.min(WIDTH-p.w,p.x+dir*CONFIG.moveSpeed*dt));if(dir){p.facing=dir;p.walk+=dt*12;}else p.walk=0;const bottom=p.y+p.h;p.vy+=CONFIG.gravity*dt;p.y+=p.vy*dt;p.grounded=false;p.standing=null;if(p.vy>=0){for(const b of platforms){if(p.x+p.w>b.x&&p.x<b.x+b.w&&bottom<=b.y+0.01&&p.y+p.h>=b.y){p.y=b.y-p.h;p.vy=0;p.grounded=true;p.standing=b;break;}}}}
