import {style} from '@vanilla-extract/css';
import {vars} from '../../theme/contract.css.ts';
export const row=style({display:'flex',alignItems:'center',gap:vars.space[3],minBlockSize:'2.5rem',paddingBlock:vars.space[2],borderBlockEnd:`1px solid ${vars.color.border}`,minInlineSize:0});
export const label=style({display:'flex',alignItems:'center',gap:vars.space[2],flex:'1 1 auto',minInlineSize:0});
