import type { SenderIcon } from './catalog';

// Official favicons, resized for local use.
// https://weareher.com/favicon.ico
import herAsset from './assets/exp-herdating.webp?url';
// https://www.zoosk.com/favicon.ico
import zooskAsset from './assets/exp-zoosk.webp?url';
// https://www.parship.de/favicon.ico
import parshipAsset from './assets/exp-parship.webp?url';
// https://muzz.com/favicon.ico?favicon.15-gy7u3h8vyu.ico
import muzzAsset from './assets/exp-muzz.webp?url';
// https://www.elitesingles.com/favicon.ico
import eliteSinglesAsset from './assets/exp-elitesingles.webp?url';
// https://www.silversingles.com/favicon.ico
import silverSinglesAsset from './assets/exp-silversingles.webp?url';
// https://www.jdate.com/favicon.ico
import jdateAsset from './assets/exp-jdate.webp?url';
// https://www.christianmingle.com/favicon.ico
import christianMingleAsset from './assets/exp-christianmingle.webp?url';
// https://www.vans.com/favicon.ico
import vansAsset from './assets/exp-vans.webp?url';
// https://www.crocs.com/favicon.ico?favicon.22nj16g_sml_u.ico
import crocsAsset from './assets/exp-crocs.webp?url';
// https://eu.patagonia.com/on/demandware.static/Sites-patagonia-eu-Site/-/default/dw9d280b09/images/favicons/favicon-16x16.png
import patagoniaAsset from './assets/exp-patagonia.webp?url';
// https://www.timberland.com/favicon.ico
import timberlandAsset from './assets/exp-timberland.webp?url';
// https://www.birkenstock.com/on/demandware.static/Sites-EU-Site/-/default/dwe13a3866/images/favicons/favicon-32x32.png
import birkenstockAsset from './assets/exp-birkenstock.webp?url';
// https://www.skechers.com/favicon.ico
import skechersAsset from './assets/exp-skechers.webp?url';
// https://www.wendys.com/themes/custom/wendys_main/favicons/favicon.ico
import wendysAsset from './assets/exp-wendys.webp?url';
// https://www.chick-fil-a.com/wp-content/themes/cfa/favicon/favicon-32x32.png
import chickFilaAsset from './assets/exp-chickfila.webp?url';

export const CONSUMER_ICONS: readonly SenderIcon[] = [
  { id: 'herdating', name: 'HER', category: 'dating', domains: ['weareher.com'], paths: [], asset: herAsset },
  { id: 'zoosk', name: 'Zoosk', category: 'dating', domains: ['zoosk.com'], paths: [], asset: zooskAsset },
  { id: 'parship', name: 'Parship', category: 'dating', domains: ['parship.de'], paths: [], asset: parshipAsset },
  { id: 'muzz', name: 'Muzz', category: 'dating', domains: ['muzz.com'], paths: [], asset: muzzAsset },
  { id: 'elitesingles', name: 'EliteSingles', category: 'dating', domains: ['elitesingles.com'], paths: [], asset: eliteSinglesAsset },
  { id: 'silversingles', name: 'SilverSingles', category: 'dating', domains: ['silversingles.com'], paths: [], asset: silverSinglesAsset },
  { id: 'jdate', name: 'Jdate', category: 'dating', domains: ['jdate.com'], paths: [], asset: jdateAsset },
  { id: 'christianmingle', name: 'Christian Mingle', category: 'dating', domains: ['christianmingle.com'], paths: [], asset: christianMingleAsset },
  { id: 'vans', name: 'Vans', category: 'fashion', domains: ['vans.com'], paths: [], asset: vansAsset },
  { id: 'crocs', name: 'Crocs', category: 'fashion', domains: ['crocs.com'], paths: [], asset: crocsAsset },
  { id: 'patagonia', name: 'Patagonia', category: 'fashion', domains: ['patagonia.com'], paths: [], asset: patagoniaAsset },
  { id: 'timberland', name: 'Timberland', category: 'fashion', domains: ['timberland.com'], paths: [], asset: timberlandAsset },
  { id: 'birkenstock', name: 'Birkenstock', category: 'fashion', domains: ['birkenstock.com'], paths: [], asset: birkenstockAsset },
  { id: 'skechers', name: 'Skechers', category: 'fashion', domains: ['skechers.com'], paths: [], asset: skechersAsset },
  { id: 'wendys', name: "Wendy's", category: 'food', domains: ['wendys.com'], paths: [], asset: wendysAsset },
  { id: 'chickfila', name: 'Chick-fil-A', category: 'food', domains: ['chick-fil-a.com'], paths: [], asset: chickFilaAsset },
];
