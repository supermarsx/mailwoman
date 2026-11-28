import {style} from '@vanilla-extract/css';
import {vars} from '../../theme/contract.css.ts';
export const list=style({listStyle:'none',padding:0});
export const row=style({display:'flex',alignItems:'center',gap:'12px',padding:'12px 0',borderBottom:`${vars.border.rule} solid ${vars.color.border}`});
export const details=style({flex:1,minWidth:0});
