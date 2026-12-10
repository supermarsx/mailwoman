// Every bundled sender icon, as one list. Data only: this module and the catalogue files it
// imports (paths and small inlined images, about 180 KB brotli) form the lazily loaded
// `brand-index` chunk with the brand index (scripts/chunkPlan.ts), so the mailbox's first
// download does not carry them. match.ts loads it on the first lookup.
import {REGIONAL_SENDER_ICONS} from './regional.ts';
import {EXPANDED_SENDER_ICONS} from './expanded.ts';
import {SENDER_ICONS,type SenderIcon} from './catalog.ts';
import {CONSUMER_ICONS} from './consumer.ts';
import {ENTERPRISE_ICONS} from './enterprise.ts';
import {HEALTH_INDUSTRY_ICONS} from './healthIndustry.ts';
import {INFRASTRUCTURE_ICONS} from './infrastructure.ts';

const CIVIC_PATH='M12 2 2 7v2h20V7L12 2ZM4 11h3v8H4v-8Zm6.5 0h3v8h-3v-8Zm6.5 0h3v8h-3v-8ZM2 21h20v2H2v-2Z';
const government=(name:string,domains:string[]):SenderIcon=>({id:'government',name,domains,paths:[CIVIC_PATH]});
const GOVERNMENT_ICONS=[
 government('Segurança Social',['seg-social.gov.pt']),
 government('Justiça',['justica.gov.pt','mj.pt']),
 government('Defesa Nacional',['defesa.pt','defesa.gov.pt']),
 government('SNS 24',['sns24.gov.pt']),
 government('Instituto do Emprego e Formação Profissional',['iefp.pt']),
 government('Instituto da Mobilidade e dos Transportes',['imt-ip.pt']),
 government('ANACOM',['anacom.pt']),
 government('Autoridade de Supervisão de Seguros e Fundos de Pensões',['asf.com.pt']),
 government('Comissão do Mercado de Valores Mobiliários',['cmvm.pt']),
 government('Banco de Portugal',['bportugal.pt']),
 government('Instituto Nacional de Estatística',['ine.pt']),
 government('Agência para a Integração, Migrações e Asilo',['aima.gov.pt']),
 government('Direção-Geral do Ensino Superior',['dges.gov.pt']),
 government('Portugal',['gov.pt']),
 government('United Kingdom government',['gov.uk']),
 government('United States government',['gov']),
 government('European Union',['europa.eu']),
 government('France government',['gouv.fr']),
 government('Spain government',['gob.es']),
 government('Brazil government',['gov.br']),
 government('Canada government',['gc.ca']),
 government('Australia government',['gov.au']),
];
export const ALL_SENDER_ICONS:readonly SenderIcon[]=[
 ...SENDER_ICONS,...EXPANDED_SENDER_ICONS,...REGIONAL_SENDER_ICONS,
 ...CONSUMER_ICONS,...ENTERPRISE_ICONS,...HEALTH_INDUSTRY_ICONS,...INFRASTRUCTURE_ICONS,
 ...GOVERNMENT_ICONS,
];
