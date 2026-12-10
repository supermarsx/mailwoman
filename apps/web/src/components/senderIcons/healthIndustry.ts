import type { SenderIcon } from './catalog';
import grupohpasaudeAsset from './assets/exp-grupohpasaude.webp?url';
import trofasaudeAsset from './assets/exp-trofasaude.webp?url';
import hospitaldaluzAsset from './assets/exp-hospitaldaluz.webp?url';
import nhsAsset from './assets/exp-nhs.webp?url';
import healthdirectAsset from './assets/exp-healthdirect.webp?url';
import mayoclinicAsset from './assets/exp-mayoclinic.webp?url';
import clevelandclinicAsset from './assets/exp-clevelandclinic.webp?url';
import mountsinaiAsset from './assets/exp-mountsinai.webp?url';
import stanfordhealthcareAsset from './assets/exp-stanfordhealthcare.webp?url';
import labcorpAsset from './assets/exp-labcorp.webp?url';
import questdiagnosticsAsset from './assets/exp-questdiagnostics.webp?url';
import aphpAsset from './assets/exp-aphp.webp?url';
import jcsAsset from './assets/exp-jcs.webp?url';
import synlabAsset from './assets/exp-synlab.webp?url';
import unilabsAsset from './assets/exp-unilabs.webp?url';
import medicareAsset from './assets/exp-medicare.webp?url';
import luzsaudeAsset from './assets/exp-luzsaude.webp?url';
import amgenAsset from './assets/exp-amgen.webp?url';
import bristolmyerssquibbAsset from './assets/exp-bristolmyerssquibb.webp?url';
import elilillyAsset from './assets/exp-elililly.webp?url';
import gileadsciencesAsset from './assets/exp-gileadsciences.webp?url';
import biontechAsset from './assets/exp-biontech.webp?url';
import takedaAsset from './assets/exp-takeda.webp?url';
import regeneronAsset from './assets/exp-regeneron.webp?url';
import biogenAsset from './assets/exp-biogen.webp?url';
import tevaAsset from './assets/exp-teva.webp?url';
import edfAsset from './assets/exp-edf.webp?url';
import rweAsset from './assets/exp-rwe.webp?url';
import vattenfallAsset from './assets/exp-vattenfall.webp?url';
import octopusenergyAsset from './assets/exp-octopusenergy.webp?url';
import esbAsset from './assets/exp-esb.webp?url';
import erseAsset from './assets/exp-erse.webp?url';

export const HEALTH_INDUSTRY_ICONS: readonly SenderIcon[] = [
  // Official website favicon: https://d2k1crfmot9vtj.cloudfront.net/images/favicons/LOGO%20BRANCO_CUF_FAVICON.png
  { id: "grupohpasaude", name: "Grupo HPA Saúde", category: "health", domains: ["grupohpa.com"], paths: [], asset: grupohpasaudeAsset },
  // Official website favicon: https://www.trofasaude.pt/wp-content/themes/gsk-principal/favicon/favicon-32x32.png?v=2
  { id: "trofasaude", name: "Trofa Saúde", category: "health", domains: ["trofasaude.pt", "trofasaude.com", "hospitaldatrofa.pt"], paths: [], asset: trofasaudeAsset },
  // Official website favicon: https://www.hospitaldaluz.pt/favicon.ico
  { id: "hospitaldaluz", name: "Hospital da Luz", category: "health", domains: ["hospitaldaluz.pt"], paths: [], asset: hospitaldaluzAsset },
  // Official website favicon: https://www.nhs.uk/static/nhsuk/img/favicons/favicon-192x192.43924bfe6c7e.png
  { id: "nhs", name: "NHS", category: "health", domains: ["nhs.uk", "nhs.net"], paths: [], asset: nhsAsset },
  // Official website favicon: https://www.healthdirect.gov.au/globalassets/favicons/healthdirect_logo_pebbles_rgb-white-bg.png?format=png&width=96&height=96&quality=100&version=2&rmode=crop&hmac=fb83cb8a58138ef5ef0da8c3ce956b699704552e7ec2be3faf12c8179bf2576d
  { id: "healthdirect", name: "Healthdirect Australia", category: "health", domains: ["healthdirect.gov.au"], paths: [], asset: healthdirectAsset },
  // Official website favicon: https://www.mayoclinic.org/favicon.ico
  { id: "mayoclinic", name: "Mayo Clinic", category: "health", domains: ["mayoclinic.org", "mayo.edu"], paths: [], asset: mayoclinicAsset },
  // Official website favicon: https://my.clevelandclinic.org/assets/imgs/touch-icon-iphone.png
  { id: "clevelandclinic", name: "Cleveland Clinic", category: "health", domains: ["clevelandclinic.org"], paths: [], asset: clevelandclinicAsset },
  // Official website favicon: https://www.mountsinai.org/favicon.ico
  { id: "mountsinai", name: "Mount Sinai Health System", category: "health", domains: ["mountsinai.org"], paths: [], asset: mountsinaiAsset },
  // Official website favicon: https://stanfordhealthcare.org/etc/clientlibs/shc/main/img/favicon.ico
  { id: "stanfordhealthcare", name: "Stanford Health Care", category: "health", domains: ["stanfordhealthcare.org"], paths: [], asset: stanfordhealthcareAsset },
  // Official website favicon: https://www.labcorp.com/etc.clientlibs/labcorpfuturevisionaem/clientlibs/clientlib-sitebase/resources/images/favicon.ico
  { id: "labcorp", name: "Labcorp", category: "health", domains: ["labcorp.com"], paths: [], asset: labcorpAsset },
  // Official website favicon: https://www.questdiagnostics.com/etc.clientlibs/corporate/clientlibs/clientlib-site/resources/images/favicon.ico
  { id: "questdiagnostics", name: "Quest Diagnostics", category: "health", domains: ["questdiagnostics.com"], paths: [], asset: questdiagnosticsAsset },
  // Official website favicon: https://www.aphp.fr/themes/custom/aphp_23/favicon.ico
  { id: "aphp", name: "Assistance publique – Hôpitaux de Paris", category: "health", domains: ["aphp.fr"], paths: [], asset: aphpAsset },
  // Official website favicon: https://www.jcs.pt/favicon.ico
  { id: "jcs", name: "Joaquim Chaves Saúde", category: "health", domains: ["jcs.pt"], paths: [], asset: jcsAsset },
  // Official website favicon: https://www.synlab.pt/typo3conf/ext/synlab/Resources/Public/Icons/favicon.ico
  { id: "synlab", name: "Synlab", category: "health", domains: ["synlab.pt", "synlab.com"], paths: [], asset: synlabAsset },
  // Official website favicon: https://www.unilabs.pt/logo260.png
  { id: "unilabs", name: "Unilabs", category: "health", domains: ["unilabs.pt", "unilabs.com"], paths: [], asset: unilabsAsset },
  // Official website favicon: https://www.medicare.pt/assets/img/icons/favicon-32x32.png
  { id: "medicare", name: "Medicare", category: "health", domains: ["medicare.pt"], paths: [], asset: medicareAsset },
  // Official website favicon: https://www.luzsaude.pt/favicon.ico
  { id: "luzsaude", name: "Luz Saúde", category: "health", domains: ["luzsaude.pt"], paths: [], asset: luzsaudeAsset },
  // Official website favicon: https://www.amgen.com/-/media/Themes/Global/Global/Global/images/migration/Common/Icon/favicon.png
  { id: "amgen", name: "Amgen", category: "pharma", domains: ["amgen.com"], paths: [], asset: amgenAsset },
  // Official website favicon: https://www.bms.com/etc.clientlibs/bmscorpredesign/clientlibs/clientlib-site/resources/_icons/bms.ico
  { id: "bristolmyerssquibb", name: "Bristol Myers Squibb", category: "pharma", domains: ["bms.com"], paths: [], asset: bristolmyerssquibbAsset },
  // Official website favicon: https://www.lilly.com/favicon.ico
  { id: "elililly", name: "Eli Lilly and Company", category: "pharma", domains: ["lilly.com"], paths: [], asset: elilillyAsset },
  // Official website favicon: https://www.gilead.com/-/media/gileadcorpredesign/images/favicon_180.png
  { id: "gileadsciences", name: "Gilead Sciences", category: "pharma", domains: ["gilead.com"], paths: [], asset: gileadsciencesAsset },
  // Official website favicon: https://www.biontech.com/content/dam/biontech-corporate/global/icons/favicons/public/apple-touch-icon-180x180.png
  { id: "biontech", name: "BioNTech", category: "pharma", domains: ["biontech.com", "biontech.de"], paths: [], asset: biontechAsset },
  // Official website favicon: https://www.takeda.com/favicon.ico
  { id: "takeda", name: "Takeda", category: "pharma", domains: ["takeda.com"], paths: [], asset: takedaAsset },
  // Official website favicon: https://www.regeneron.com/favicon.ico
  { id: "regeneron", name: "Regeneron", category: "pharma", domains: ["regeneron.com"], paths: [], asset: regeneronAsset },
  // Official website favicon: https://www.biogen.com/content/dam/corporate/international/global/en-US/www/apple-touch-icon-180x180.png
  { id: "biogen", name: "Biogen", category: "pharma", domains: ["biogen.com"], paths: [], asset: biogenAsset },
  // Official website favicon: https://www.tevapharm.com/globalassets/scs-branded-images/favicon/teva.png
  { id: "teva", name: "Teva Pharmaceuticals", category: "pharma", domains: ["tevapharm.com"], paths: [], asset: tevaAsset },
  // Official website favicon: https://www.edf.fr/favicon/default/apple-touch-icon.png
  { id: "edf", name: "EDF", category: "utility", domains: ["edf.fr", "edfenergy.com"], paths: [], asset: edfAsset },
  // Official website favicon: https://www.rwe.com/Favicons/favicon-32x32.png
  { id: "rwe", name: "RWE", category: "utility", domains: ["rwe.com"], paths: [], asset: rweAsset },
  // Official website favicon: https://group.vattenfall.com/favicon.ico?v=2
  { id: "vattenfall", name: "Vattenfall", category: "utility", domains: ["vattenfall.com"], paths: [], asset: vattenfallAsset },
  // Official website favicon: https://octopus.energy/favicon.ico?favicon.0t0le2it_4aml.ico
  { id: "octopusenergy", name: "Octopus Energy", category: "utility", domains: ["octopus.energy"], paths: [], asset: octopusenergyAsset },
  // Official website favicon: https://esb.ie/ResourcePackages/ESBCorporate/assets/dist/favicons/favicon-32x32.png
  { id: "esb", name: "ESB", category: "utility", domains: ["esb.ie"], paths: [], asset: esbAsset },
  // Official website favicon: https://www.erse.pt/favicon.ico
  { id: "erse", name: "ERSE", category: "utility", domains: ["erse.pt"], paths: [], asset: erseAsset },
];
