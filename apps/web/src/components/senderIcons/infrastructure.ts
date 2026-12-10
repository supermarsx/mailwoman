import type { SenderIcon } from './catalog';
import descopeAsset from './assets/exp-descope.webp?url';
import duoAsset from './assets/exp-duo.webp?url';
import fronteggAsset from './assets/exp-frontegg.webp?url';
import jumpcloudAsset from './assets/exp-jumpcloud.webp?url';
import logtoAsset from './assets/exp-logto.webp?url';
import oneloginAsset from './assets/exp-onelogin.webp?url';
import pingidentityAsset from './assets/exp-pingidentity.webp?url';
import stytchAsset from './assets/exp-stytch.webp?url';
import supertokensAsset from './assets/exp-supertokens.webp?url';
import workosAsset from './assets/exp-workos.webp?url';
import zitadelAsset from './assets/exp-zitadel.webp?url';
import airshipAsset from './assets/exp-airship.webp?url';
import courierAsset from './assets/exp-courier.webp?url';
import gotifyAsset from './assets/exp-gotify.webp?url';
import magicbellAsset from './assets/exp-magicbell.webp?url';
import onesignalAsset from './assets/exp-onesignal.webp?url';
import pushcutAsset from './assets/exp-pushcut.webp?url';
import pushoverAsset from './assets/exp-pushover.webp?url';
import pushwooshAsset from './assets/exp-pushwoosh.webp?url';
import pushyAsset from './assets/exp-pushy.webp?url';
import webpushrAsset from './assets/exp-webpushr.webp?url';
import wonderpushAsset from './assets/exp-wonderpush.webp?url';
import crowdstrikeAsset from './assets/exp-crowdstrike.webp?url';
import esetAsset from './assets/exp-eset.webp?url';
import keepassAsset from './assets/exp-keepass.webp?url';
import sentineloneAsset from './assets/exp-sentinelone.webp?url';
import sophosAsset from './assets/exp-sophos.webp?url';
import filebaseAsset from './assets/exp-filebase.webp?url';
import idriveAsset from './assets/exp-idrive.webp?url';
import internxtAsset from './assets/exp-internxt.webp?url';
import koofrAsset from './assets/exp-koofr.webp?url';
import synccomAsset from './assets/exp-synccom.webp?url';
import tigrisdataAsset from './assets/exp-tigrisdata.webp?url';

export const INFRASTRUCTURE_ICONS: readonly SenderIcon[] = [
  // Official website favicon: https://www.descope.com/favicon.ico
  { id: "descope", name: "Descope", category: "identity", domains: ["descope.com"], paths: [], asset: descopeAsset },
  // Official website favicon: https://duo.com/images/favicon/favicon.ico
  { id: "duo", name: "Duo Security", category: "identity", domains: ["duo.com"], paths: [], asset: duoAsset },
  // Official website favicon: https://frontegg.com/apple-touch-icon.png
  { id: "frontegg", name: "Frontegg", category: "identity", domains: ["frontegg.com"], paths: [], asset: fronteggAsset },
  // Official website favicon: https://jumpcloud.com/wp-content/themes/jumpcloud/assets/images/favicons/apple-icon-57x57-light.png
  { id: "jumpcloud", name: "JumpCloud", category: "identity", domains: ["jumpcloud.com"], paths: [], asset: jumpcloudAsset },
  // Official website favicon: https://logto.io/assets/apple-touch-icon-BEsXynRc.png
  { id: "logto", name: "Logto", category: "identity", domains: ["logto.io"], paths: [], asset: logtoAsset },
  // Official website favicon: https://www.onelogin.com:443/favicon.ico
  { id: "onelogin", name: "OneLogin", category: "identity", domains: ["onelogin.com"], paths: [], asset: oneloginAsset },
  // Official website favicon: https://www.pingidentity.com/etc.clientlibs/settings/wcm/designs/pic6/assets/resources/images/favicon.ico
  { id: "pingidentity", name: "Ping Identity", category: "identity", domains: ["pingidentity.com"], paths: [], asset: pingidentityAsset },
  // Official website favicon: https://stytch.com/favicon.ico
  { id: "stytch", name: "Stytch", category: "identity", domains: ["stytch.com"], paths: [], asset: stytchAsset },
  // Official website favicon: https://supertokens.com/favicon.ico?favicon.2t8u_91-9vkon.ico
  { id: "supertokens", name: "SuperTokens", category: "identity", domains: ["supertokens.com"], paths: [], asset: supertokensAsset },
  // Official website favicon: https://cdn.prod.website-files.com/621f54116cab10f6e9215d8b/6a44e9f137f7ee438717c16d_favicon%202.ico
  { id: "workos", name: "WorkOS", category: "identity", domains: ["workos.com"], paths: [], asset: workosAsset },
  // Official website favicon: https://zitadel.com/favicon.ico
  { id: "zitadel", name: "ZITADEL", category: "identity", domains: ["zitadel.com"], paths: [], asset: zitadelAsset },
  // Official website favicon: https://www.airship.com/wp-content/uploads/2025/11/cropped-faviconV2-32x32.png
  { id: "airship", name: "Airship", category: "push", domains: ["airship.com"], paths: [], asset: airshipAsset },
  // Official website favicon: https://framerusercontent.com/images/ZBz9JuzP0RE7ABhWaK0AELjAjY0.png
  { id: "courier", name: "Courier", category: "push", domains: ["courier.com"], paths: [], asset: courierAsset },
  // Official website favicon: https://gotify.net/img/favicon.png
  { id: "gotify", name: "Gotify", category: "push", domains: ["gotify.net"], paths: [], asset: gotifyAsset },
  // Official website favicon: https://www.magicbell.com/static/img/favicon/favicon-180x180.png
  { id: "magicbell", name: "MagicBell", category: "push", domains: ["magicbell.com"], paths: [], asset: magicbellAsset },
  // Official website favicon: https://onesignal.com/favicon-96x96.png
  { id: "onesignal", name: "OneSignal", category: "push", domains: ["onesignal.com"], paths: [], asset: onesignalAsset },
  // Official website favicon: https://www.pushcut.io/assets/pushcut-icon.png
  { id: "pushcut", name: "Pushcut", category: "push", domains: ["pushcut.io"], paths: [], asset: pushcutAsset },
  // Official website favicon: https://pushover.net/favicon.ico
  { id: "pushover", name: "Pushover", category: "push", domains: ["pushover.net"], paths: [], asset: pushoverAsset },
  // Official website favicon: https://www.pushwoosh.com/favicon.ico
  { id: "pushwoosh", name: "Pushwoosh", category: "push", domains: ["pushwoosh.com"], paths: [], asset: pushwooshAsset },
  // Official website favicon: https://pushy.me/img/favicon.png
  { id: "pushy", name: "Pushy", category: "push", domains: ["pushy.me"], paths: [], asset: pushyAsset },
  // Official website favicon: https://www.webpushr.com/apple-touch-icon.png
  { id: "webpushr", name: "Webpushr", category: "push", domains: ["webpushr.com"], paths: [], asset: webpushrAsset },
  // Official website favicon: https://www.wonderpush.com/wp-content/uploads/2023/12/cropped-cropped-favicon-32x32.png
  { id: "wonderpush", name: "WonderPush", category: "push", domains: ["wonderpush.com"], paths: [], asset: wonderpushAsset },
  // Official website favicon: https://www.crowdstrike.com/etc.clientlibs/crowdstrike/clientlibs/crowdstrike-common/resources/favicon.ico
  { id: "crowdstrike", name: "CrowdStrike", category: "security", domains: ["crowdstrike.com"], paths: [], asset: crowdstrikeAsset },
  // Official website favicon: https://web-assets.eset.com/typo3conf/ext/eset_base/Resources/Public/icons/favicon.ico
  { id: "eset", name: "ESET", category: "security", domains: ["eset.com"], paths: [], asset: esetAsset },
  // Official website favicon: https://keepass.info/favicon.ico
  { id: "keepass", name: "KeePass", category: "security", domains: ["keepass.info"], paths: [], asset: keepassAsset },
  // Official website favicon: https://www.sentinelone.com/favicon.ico
  { id: "sentinelone", name: "SentinelOne", category: "security", domains: ["sentinelone.com"], paths: [], asset: sentineloneAsset },
  // Official website favicon: https://www.sophos.com/favicon.ico
  { id: "sophos", name: "Sophos", category: "security", domains: ["sophos.com"], paths: [], asset: sophosAsset },
  // Official website favicon: https://filebase.com/favicon-32x32.png?v=b5362f1edeef1df41d42540c6094b1ce
  { id: "filebase", name: "Filebase", category: "storage", domains: ["filebase.com"], paths: [], asset: filebaseAsset },
  // Official website favicon: https://www.idrive.com/include/images/favicon.ico
  { id: "idrive", name: "IDrive", category: "storage", domains: ["idrive.com"], paths: [], asset: idriveAsset },
  // Official website favicon: https://internxt.com/favicon.ico
  { id: "internxt", name: "Internxt", category: "storage", domains: ["internxt.com"], paths: [], asset: internxtAsset },
  // Official website favicon: https://koofr.eu/favicon.ico
  { id: "koofr", name: "Koofr", category: "storage", domains: ["koofr.eu"], paths: [], asset: koofrAsset },
  // Official website favicon: https://www.sync.com/hubfs/favicon.ico
  { id: "synccom", name: "Sync.com", category: "storage", domains: ["sync.com"], paths: [], asset: synccomAsset },
  // Official website favicon: https://www.tigrisdata.com/favicon.jpg
  { id: "tigrisdata", name: "Tigris Data", category: "storage", domains: ["tigrisdata.com"], paths: [], asset: tigrisdataAsset },
];
