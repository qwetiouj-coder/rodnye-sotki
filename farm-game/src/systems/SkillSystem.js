import {MAX_SKILL_LEVEL} from '../config/tools.js';
export function skillThreshold(level){return Math.round(100*1.4**(level-1));}
export function gainSkill(state,id,amount){const s=state.skills[id];const before=s.level;if(s.level>=MAX_SKILL_LEVEL)return false;s.xp+=amount;while(s.level<MAX_SKILL_LEVEL&&s.xp>=skillThreshold(s.level)){s.xp-=skillThreshold(s.level);s.level++;}if(s.level===MAX_SKILL_LEVEL)s.xp=0;return s.level>before;}
