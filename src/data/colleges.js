// Division I college football for Career Mode: the divisions, their conferences (2026 alignment) and the
// schools in each, with colours for the jersey your player wears there. Each school is
// "Name|badge letters|primary|secondary" with an optional "|jersey|numbers" when the school's game jersey
// isn't simply its primary colour with white numbers (LSU: white with purple numbers). A "*" after the
// name marks a national power (more wins, more eyes on you, more players ahead of you).
const FBS = {
  SEC: [
    "Alabama*|BAMA|#9e1b32|#ffffff", "Arkansas|ARK|#9d2235|#ffffff", "Auburn|AU|#0c2340|#e87722", "Florida*|UF|#0021a5|#fa4616",
    "Georgia*|UGA|#ba0c2f|#000000", "Kentucky|UK|#0033a0|#ffffff", "LSU*|LSU|#461d7c|#fdd023|#ffffff|#461d7c", "Mississippi State|MSU|#660000|#ffffff",
    "Missouri|MIZ|#000000|#f1b82d", "Oklahoma*|OU|#841617|#fdf9d8", "Ole Miss|OM|#ce1126|#14213d|#14213d|#ffffff", "South Carolina|SC|#73000a|#000000",
    "Tennessee*|UT|#ff8200|#ffffff", "Texas*|TEX|#bf5700|#ffffff", "Texas A&M*|TAMU|#500000|#ffffff", "Vanderbilt|VU|#000000|#cfae70|#000000|#cfae70",
  ],
  "Big Ten": [
    "Illinois|ILL|#13294b|#e84a27", "Indiana|IU|#990000|#eeedeb", "Iowa|IOWA|#000000|#ffcd00|#000000|#ffcd00", "Maryland|UMD|#e03a3e|#ffd520",
    "Michigan*|UM|#00274c|#ffcb05|#00274c|#ffcb05", "Michigan State|MSU|#18453b|#ffffff", "Minnesota|MINN|#7a0019|#ffcc33", "Nebraska|NEB|#e41c38|#ffffff",
    "Northwestern|NU|#4e2a84|#ffffff", "Ohio State*|OSU|#bb0000|#666666", "Oregon*|ORE|#154733|#fee123|#154733|#fee123", "Penn State*|PSU|#041e42|#ffffff",
    "Purdue|PUR|#000000|#cfb991|#000000|#cfb991", "Rutgers|RU|#cc0033|#ffffff", "UCLA|UCLA|#2d68c4|#f2a900|#2d68c4|#ffffff", "USC*|USC|#990000|#ffc72c|#990000|#ffc72c",
    "Washington|UW|#4b2e83|#b7a57a|#4b2e83|#ffffff", "Wisconsin|WIS|#c5050c|#ffffff",
  ],
  ACC: [
    "Boston College|BC|#98002e|#bc9b6a", "California|CAL|#003262|#fdb515|#003262|#fdb515", "Clemson*|CLEM|#f56600|#522d80", "Duke|DUKE|#003087|#ffffff",
    "Florida State*|FSU|#782f40|#ceb888|#782f40|#ffffff", "Georgia Tech|GT|#b3a369|#003057|#ffffff|#003057", "Louisville|LOU|#ad0000|#000000", "Miami*|MIA|#005030|#f47321|#005030|#f47321",
    "NC State|NCST|#cc0000|#ffffff", "North Carolina|UNC|#7bafd4|#13294b|#7bafd4|#ffffff", "Pittsburgh|PITT|#003594|#ffb81c|#003594|#ffb81c", "SMU|SMU|#0033a0|#c8102e",
    "Stanford|STAN|#8c1515|#ffffff", "Syracuse|CUSE|#f76900|#002d72|#f76900|#002d72", "Virginia|UVA|#232d4b|#f84c1e", "Virginia Tech|VT|#630031|#cf4420",
    "Wake Forest|WAKE|#000000|#9e7e38|#000000|#9e7e38",
  ],
  "Big 12": [
    "Arizona|ARIZ|#cc0033|#003366|#003366|#ffffff", "Arizona State|ASU|#8c1d40|#ffc627|#8c1d40|#ffc627", "Baylor|BU|#154734|#ffb81c|#154734|#ffb81c", "BYU|BYU|#002e5d|#ffffff",
    "Cincinnati|CIN|#e00122|#000000", "Colorado|CU|#000000|#cfb87c|#000000|#cfb87c", "Houston|HOU|#c8102e|#ffffff", "Iowa State|ISU|#c8102e|#f1be48",
    "Kansas|KU|#0051ba|#e8000d", "Kansas State|KSU|#512888|#ffffff", "Oklahoma State|OKST|#ff7300|#000000|#000000|#ff7300", "TCU|TCU|#4d1979|#ffffff",
    "Texas Tech|TTU|#cc0000|#000000|#000000|#cc0000", "UCF|UCF|#000000|#ba9b37|#000000|#ba9b37", "Utah|UTAH|#cc0000|#ffffff", "West Virginia|WVU|#002855|#eaaa00|#002855|#eaaa00",
  ],
  "Pac-12": [
    "Boise State|BSU|#0033a0|#d64309", "Colorado State|CSU|#1e4d2b|#c8c372", "Fresno State|FRES|#db0032|#002e6d", "Oregon State|ORST|#dc4405|#000000|#000000|#dc4405",
    "San Diego State|SDSU|#a6192e|#000000", "Texas State|TXST|#501214|#8d734a", "Utah State|USU|#0f2439|#ffffff", "Washington State|WSU|#981e32|#5e6a71",
  ],
  "Mountain West": [
    "Air Force|AF|#003087|#8a8d8f", "Hawaii|HAW|#024731|#ffffff", "Nevada|NEV|#003366|#807f84", "New Mexico|UNM|#ba0c2f|#a7a8aa",
    "Northern Illinois|NIU|#ba0c2f|#000000", "San Jose State|SJSU|#0055a2|#e5a823", "UNLV|UNLV|#cf0a2c|#666666", "UTEP|UTEP|#041e42|#ff8200|#041e42|#ff8200",
    "Wyoming|WYO|#492f24|#ffc425|#492f24|#ffc425",
  ],
  "American": [
    "Army|ARMY|#000000|#d3bc8d|#000000|#d3bc8d", "Charlotte|CLT|#005035|#a49665", "East Carolina|ECU|#592a8a|#fdc82f|#592a8a|#fdc82f", "Florida Atlantic|FAU|#003366|#cc0000",
    "Memphis|MEM|#003087|#898d8d", "Navy|NAVY|#00205b|#c5b783|#00205b|#c5b783", "North Texas|UNT|#00853e|#ffffff", "Rice|RICE|#00205b|#c1c6c8",
    "South Florida|USF|#006747|#cfc493", "Temple|TEM|#9d2235|#ffffff", "Tulane|TUL|#006747|#418fde", "Tulsa|TULS|#002d72|#c5b783",
    "UAB|UAB|#1e6b52|#f4c300", "UTSA|UTSA|#0c2340|#f15a22",
  ],
  "Sun Belt": [
    "App State|APP|#000000|#ffcc00|#000000|#ffcc00", "Arkansas State|ARST|#cc092f|#000000", "Coastal Carolina|CCU|#006f71|#a27752", "Georgia Southern|GASO|#011e41|#a3925c",
    "Georgia State|GAST|#0039a6|#c60c30", "James Madison|JMU|#450084|#cbb677|#450084|#cbb677", "Louisiana|ULL|#ce181e|#ffffff", "Louisiana Tech|LT|#002f8b|#e31b23",
    "Louisiana-Monroe|ULM|#840029|#bd955a", "Marshall|MRSH|#00b140|#ffffff", "Old Dominion|ODU|#003057|#7c878e", "South Alabama|USA|#00205b|#bf0d3e",
    "Southern Miss|USM|#000000|#ffab00|#000000|#ffab00", "Troy|TROY|#8a2432|#b3b5b8",
  ],
  MAC: [
    "Akron|AKR|#041e42|#a89968", "Ball State|BALL|#ba0c2f|#ffffff", "Bowling Green|BGSU|#fe5000|#4f2c1d", "Buffalo|BUFF|#005bbb|#ffffff",
    "Central Michigan|CMU|#6a0032|#ffc82e|#6a0032|#ffc82e", "Eastern Michigan|EMU|#006633|#ffffff", "Kent State|KENT|#002664|#eaab00|#002664|#eaab00", "Miami (OH)|MOH|#c3142d|#ffffff",
    "Ohio|OHIO|#00694e|#ffffff", "Sacramento State|SAC|#043927|#c4b581", "Toledo|TOL|#15397f|#ffda00|#15397f|#ffda00", "UMass|UMA|#881c1c|#ffffff",
    "Western Michigan|WMU|#6c4023|#b5a167",
  ],
  "Conference USA": [
    "Delaware|DEL|#00539f|#ffd200|#00539f|#ffd200", "FIU|FIU|#081e3f|#b6862c", "Jacksonville State|JVST|#cc0000|#ffffff", "Kennesaw State|KSU|#000000|#fdbb30|#000000|#fdbb30",
    "Liberty|LIB|#002d62|#c41230", "Middle Tennessee|MTSU|#0066cc|#ffffff", "Missouri State|MOST|#5e0009|#ffffff", "New Mexico State|NMSU|#861f41|#ffffff",
    "Sam Houston|SHSU|#f76800|#ffffff", "Western Kentucky|WKU|#c60c30|#ffffff",
  ],
  Independent: ["Notre Dame*|ND|#0c2340|#c99700|#0c2340|#c99700", "UConn|UCON|#000e2f|#ffffff"],
};
const FCS = {
  "Big Sky": [
    "Montana|MONT|#70002e|#999999", "Montana State|MTST|#003875|#b9975b|#003875|#b9975b", "Eastern Washington|EWU|#a10022|#000000", "Idaho|IDHO|#000000|#b3a369|#000000|#b3a369",
    "Idaho State|IDST|#ff671f|#000000", "Northern Arizona|NAU|#003466|#ffd200|#003466|#ffd200", "Northern Colorado|UNC|#013c65|#f6b000|#013c65|#f6b000", "Portland State|PSU|#154734|#ffffff",
    "UC Davis|UCD|#002855|#b3a369|#002855|#b3a369", "Weber State|WSU|#492365|#ffffff", "Cal Poly|CP|#154734|#bd8b13|#154734|#bd8b13",
  ],
  "Missouri Valley": [
    "North Dakota State|NDSU|#0a5640|#ffc72a|#0a5640|#ffc72a", "South Dakota State|SDST|#0033a0|#ffd100|#0033a0|#ffd100", "North Dakota|UND|#009a44|#000000", "South Dakota|USD|#ad0000|#ffffff",
    "Northern Iowa|UNI|#4b116f|#ffcc00|#4b116f|#ffcc00", "Illinois State|ILST|#ce1126|#ffffff", "Southern Illinois|SIU|#720000|#ffffff", "Youngstown State|YSU|#e51937|#ffffff",
    "Indiana State|INST|#00669a|#ffffff", "Murray State|MUR|#002144|#ecac00|#002144|#ecac00",
  ],
  CAA: [
    "Villanova|NOVA|#00205b|#13b5ea", "William & Mary|W&M|#115740|#b9975b|#115740|#b9975b", "Richmond|RICH|#990000|#000066", "Rhode Island|URI|#75b2dd|#002147|#75b2dd|#002147",
    "Maine|ME|#003263|#b0d7ff", "New Hampshire|UNH|#041e42|#ffffff", "Elon|ELON|#73000a|#b59a57", "Monmouth|MONM|#041e42|#ffffff",
    "Stony Brook|SBU|#990000|#16243e", "Towson|TOW|#000000|#ffbb00|#000000|#ffbb00", "Hampton|HAMP|#002d62|#ffffff", "Albany|ALB|#46166b|#eeb211|#46166b|#eeb211",
    "Campbell|CAM|#ff7500|#000000", "North Carolina A&T|NCAT|#004684|#fdb927|#004684|#fdb927", "Bryant|BRY|#000000|#c8a364|#000000|#c8a364",
  ],
  SoCon: [
    "Chattanooga|UTC|#00386b|#e0aa0f|#00386b|#e0aa0f", "Furman|FUR|#582c83|#ffffff", "Mercer|MER|#f76800|#000000", "Samford|SAM|#002c5f|#c8102e",
    "Wofford|WOF|#000000|#886e4c|#000000|#886e4c", "Western Carolina|WCU|#592c88|#c1a875|#592c88|#c1a875", "The Citadel|CIT|#3975b7|#ffffff", "VMI|VMI|#ae122a|#ffd619",
    "East Tennessee State|ETSU|#041e42|#ffc72c|#041e42|#ffc72c",
  ],
  Southland: [
    "Incarnate Word|UIW|#cb333b|#000000", "Nicholls|NICH|#c41230|#a0a1a3", "McNeese|MCN|#00529b|#ffd204|#00529b|#ffd204", "Southeastern Louisiana|SELA|#006341|#eaaa00|#006341|#eaaa00",
    "Lamar|LAM|#e31837|#ffffff", "Houston Christian|HCU|#00539b|#f37021", "Northwestern State|NWST|#492f92|#f78f1e", "East Texas A&M|ETAM|#003a70|#ffc72c|#003a70|#ffc72c",
    "Stephen F. Austin|SFA|#5f259f|#ffffff",
  ],
  UAC: [
    "Abilene Christian|ACU|#4f2170|#ffffff", "Tarleton State|TAR|#4f2d7f|#ffffff", "Southern Utah|SUU|#c8102e|#ffffff", "Utah Tech|UTU|#ba1c21|#003058",
    "Austin Peay|APSU|#c41e3a|#ffffff", "Central Arkansas|UCA|#4f2d7f|#a7a9ac", "Eastern Kentucky|EKU|#861f41|#ffffff", "North Alabama|UNA|#46166b|#db9f11|#46166b|#db9f11",
    "West Georgia|UWG|#0656a5|#da291c",
  ],
  Patriot: ["Holy Cross|HC|#602d89|#ffffff", "Lafayette|LAF|#98002e|#ffffff", "Lehigh|LEH|#653819|#ffffff", "Bucknell|BUCK|#003865|#e87722", "Colgate|COLG|#821019|#ffffff", "Fordham|FOR|#860038|#ffffff", "Georgetown|GTWN|#041e42|#8d817b"],
  Ivy: ["Harvard|HARV|#a51c30|#ffffff", "Yale|YALE|#00356b|#ffffff", "Princeton|PRIN|#000000|#ff8f00|#000000|#ff8f00", "Penn|PENN|#011f5b|#990000", "Columbia|CLMB|#75aadb|#00205b|#75aadb|#00205b", "Cornell|COR|#b31b1b|#ffffff", "Brown|BRWN|#4e3629|#c00404", "Dartmouth|DART|#00693e|#ffffff"],
  SWAC: [
    "Jackson State|JSU|#002147|#ffffff", "Southern|SOU|#0067b1|#fdd023|#0067b1|#fdd023", "Grambling State|GRAM|#000000|#ffd51a|#000000|#ffd51a", "Alabama State|ALST|#000000|#c99700|#000000|#c99700",
    "Alabama A&M|AAMU|#660000|#ffffff", "Florida A&M|FAMU|#f47920|#00843d", "Prairie View A&M|PVAM|#4f2d7f|#fdb927|#4f2d7f|#fdb927", "Texas Southern|TXSO|#5f0f40|#a7a9ac",
    "Alcorn State|ALCN|#46166b|#e9a900|#46166b|#e9a900", "Bethune-Cookman|BCU|#6f263d|#f2a900|#6f263d|#f2a900", "Arkansas-Pine Bluff|UAPB|#000000|#e5a823|#000000|#e5a823", "Mississippi Valley State|MVSU|#00703c|#e31837",
  ],
  MEAC: ["North Carolina Central|NCCU|#880023|#a6a6a6", "Howard|HOW|#003a63|#e51937", "Morgan State|MORG|#0033a1|#f47937", "Delaware State|DSU|#c8102e|#0099d8", "Norfolk State|NSU|#007a53|#f3d03e|#007a53|#f3d03e", "South Carolina State|SCST|#841c26|#002f87"],
  "OVC-Big South": ["Southeast Missouri|SEMO|#c8102e|#000000", "Tennessee Tech|TTU|#4f2984|#ffdd00|#4f2984|#ffdd00", "Tennessee State|TSU|#00539f|#ffffff", "UT Martin|UTM|#0e1c4d|#ff6720", "Eastern Illinois|EIU|#004b83|#a7a8aa", "Lindenwood|LIN|#000000|#b5a36a|#000000|#b5a36a", "Gardner-Webb|GWU|#bf2c37|#000000", "Charleston Southern|CSU|#002855|#a89968", "Western Illinois|WIU|#663399|#ffcc00|#663399|#ffcc00"],
  Pioneer: ["Drake|DRKE|#004477|#ffffff", "Dayton|DAY|#ce1141|#004b8d", "San Diego|USD|#002f6c|#75bee9", "Butler|BUT|#13294b|#ffffff", "Davidson|DAV|#ac1a2f|#000000", "Marist|MAR|#c8102e|#ffffff", "Morehead State|MORE|#005eb8|#ffcf00|#005eb8|#ffcf00", "Presbyterian|PC|#0060a9|#9e1b32", "St. Thomas|STMN|#510c76|#ffffff", "Stetson|STET|#006747|#ffffff", "Valparaiso|VAL|#613318|#ffcc00|#613318|#ffcc00"],
  NEC: ["Duquesne|DUQ|#002d72|#ba0c2f", "Central Connecticut|CCSU|#1b49a2|#ffffff", "Long Island|LIU|#69b3e7|#ffc72c|#69b3e7|#000000", "Mercyhurst|MERC|#002f5f|#00a651", "Robert Morris|RMU|#14234b|#a6192e", "Stonehill|STO|#2f2a5d|#ffffff", "Wagner|WAG|#00483a|#ffffff"],
};

// each school's ESPN team id: its logo is public/college-logos/<id>.png (from ESPN, drawn by the game as 8-bit pixels)
const ESPN_ID = {"Alabama":"333","Arkansas":"8","Auburn":"2","Florida":"57","Georgia":"61","Kentucky":"96","LSU":"99","Mississippi State":"344","Missouri":"142","Oklahoma":"201","Ole Miss":"145","South Carolina":"2579","Tennessee":"2633","Texas":"251","Texas A&M":"245","Vanderbilt":"238","Illinois":"356","Indiana":"84","Iowa":"2294","Maryland":"120","Michigan":"130","Michigan State":"127","Minnesota":"135","Nebraska":"158","Northwestern":"77","Ohio State":"194","Oregon":"2483","Penn State":"213","Purdue":"2509","Rutgers":"164","UCLA":"26","USC":"30","Washington":"264","Wisconsin":"275","Boston College":"103","California":"25","Clemson":"228","Duke":"150","Florida State":"52","Georgia Tech":"59","Louisville":"97","Miami":"2390","NC State":"152","North Carolina":"153","Pittsburgh":"221","SMU":"2567","Stanford":"24","Syracuse":"183","Virginia":"258","Virginia Tech":"259","Wake Forest":"154","Arizona":"12","Arizona State":"9","Baylor":"239","BYU":"252","Cincinnati":"2132","Colorado":"38","Houston":"248","Iowa State":"66","Kansas":"2305","Kansas State":"2306","Oklahoma State":"197","TCU":"2628","Texas Tech":"2641","UCF":"2116","Utah":"254","West Virginia":"277","Boise State":"68","Colorado State":"36","Fresno State":"278","Oregon State":"204","San Diego State":"21","Texas State":"326","Utah State":"328","Washington State":"265","Air Force":"2005","Hawaii":"62","Nevada":"2440","New Mexico":"167","Northern Illinois":"2459","San Jose State":"23","UNLV":"2439","UTEP":"2638","Wyoming":"2751","Army":"349","Charlotte":"2429","East Carolina":"151","Florida Atlantic":"2226","Memphis":"235","Navy":"2426","North Texas":"249","Rice":"242","South Florida":"58","Temple":"218","Tulane":"2655","Tulsa":"202","UAB":"5","UTSA":"2636","App State":"2026","Arkansas State":"2032","Coastal Carolina":"324","Georgia Southern":"290","Georgia State":"2247","James Madison":"256","Louisiana":"309","Louisiana Tech":"2348","Louisiana-Monroe":"2433","Marshall":"276","Old Dominion":"295","South Alabama":"6","Southern Miss":"2572","Troy":"2653","Akron":"2006","Ball State":"2050","Bowling Green":"189","Buffalo":"2084","Central Michigan":"2117","Eastern Michigan":"2199","Kent State":"2309","Miami (OH)":"193","Ohio":"195","Sacramento State":"16","Toledo":"2649","UMass":"113","Western Michigan":"2711","Delaware":"48","FIU":"2229","Jacksonville State":"55","Kennesaw State":"338","Liberty":"2335","Middle Tennessee":"2393","Missouri State":"2623","New Mexico State":"166","Sam Houston":"2534","Western Kentucky":"98","Notre Dame":"87","UConn":"41","Montana":"149","Montana State":"147","Eastern Washington":"331","Idaho":"70","Idaho State":"304","Northern Arizona":"2464","Northern Colorado":"2458","Portland State":"2502","UC Davis":"302","Weber State":"2692","Cal Poly":"13","North Dakota State":"2449","South Dakota State":"2571","North Dakota":"155","South Dakota":"233","Northern Iowa":"2460","Illinois State":"2287","Southern Illinois":"79","Youngstown State":"2754","Indiana State":"282","Murray State":"93","Villanova":"222","William & Mary":"2729","Richmond":"257","Rhode Island":"227","Maine":"311","New Hampshire":"160","Elon":"2210","Monmouth":"2405","Stony Brook":"2619","Towson":"119","Hampton":"2261","Albany":"399","Campbell":"2097","North Carolina A&T":"2448","Bryant":"2803","Chattanooga":"236","Furman":"231","Mercer":"2382","Samford":"2535","Wofford":"2747","Western Carolina":"2717","The Citadel":"2643","VMI":"2678","East Tennessee State":"2193","Incarnate Word":"2916","Nicholls":"2447","McNeese":"2377","Lamar":"2320","Houston Christian":"2277","Northwestern State":"2466","East Texas A&M":"2837","Stephen F. Austin":"2617","Abilene Christian":"2000","Tarleton State":"2627","Southern Utah":"253","Utah Tech":"3101","Austin Peay":"2046","Central Arkansas":"2110","Eastern Kentucky":"2198","North Alabama":"2453","West Georgia":"2698","Holy Cross":"107","Lafayette":"322","Lehigh":"2329","Bucknell":"2083","Colgate":"2142","Fordham":"2230","Georgetown":"46","Harvard":"108","Yale":"43","Princeton":"163","Penn":"219","Columbia":"171","Cornell":"172","Brown":"225","Dartmouth":"159","Jackson State":"2296","Southern":"2582","Alabama State":"2011","Alabama A&M":"2010","Florida A&M":"50","Prairie View A&M":"2504","Texas Southern":"2640","Alcorn State":"2016","Bethune-Cookman":"2065","Arkansas-Pine Bluff":"2029","Mississippi Valley State":"2400","North Carolina Central":"2428","Howard":"47","Morgan State":"2415","Delaware State":"2169","Norfolk State":"2450","South Carolina State":"2569","Southeast Missouri":"2546","Tennessee Tech":"2635","Tennessee State":"2634","UT Martin":"2630","Eastern Illinois":"2197","Lindenwood":"2815","Gardner-Webb":"2241","Charleston Southern":"2127","Western Illinois":"2710","Drake":"2181","Dayton":"2168","San Diego":"301","Butler":"2086","Davidson":"2166","Marist":"2368","Morehead State":"2413","Presbyterian":"2506","Stetson":"56","Valparaiso":"2674","Duquesne":"2184","Central Connecticut":"2115","Long Island":"2341","Mercyhurst":"2385","Robert Morris":"2523","Stonehill":"284","Wagner":"2681","Southeastern Louisiana":"2545","Grambling State":"2755","St. Thomas":"2900"};
const BASE = (typeof import.meta !== "undefined" && import.meta.env?.BASE_URL) || "/";
const parse = (div, conf) => (s) => {
  const [n0, ab, clr, ac, j, num] = s.split("|"), star = n0.endsWith("*"), name = star ? n0.slice(0, -1) : n0;
  return { name, ab, clr, ac, jersey: j || clr, num: num || (j ? ac : "#ffffff"), div, conf, power: star, espn: ESPN_ID[name] || null };
};
const build = (div, map) => Object.fromEntries(Object.entries(map).map(([c, list]) => [c, list.map(parse(div, c))]));
export const DIVISIONS = [
  { key: "FBS", label: "Division I FBS", conferences: build("FBS", FBS) },
  { key: "FCS", label: "Division I FCS", conferences: build("FCS", FCS) },
];
// How strong a conference is: the level of play and how much the scouts trust what you did there
export const CONF_LEVEL = { SEC: 1, "Big Ten": 1, ACC: 0.88, "Big 12": 0.88, Independent: 0.6, "Pac-12": 0.66, American: 0.64, "Mountain West": 0.6, "Sun Belt": 0.6, MAC: 0.52, "Conference USA": 0.5 };
export const levelOf = (school) => (school.power ? Math.max(0.95, (CONF_LEVEL[school.conf] ?? 0.6) + 0.06) : school.div === "FCS" ? 0.36 : CONF_LEVEL[school.conf] ?? 0.55);
// a school's logo (null when there's none: the badge falls back to its letters)
export const logoOf = (s) => (s?.espn ? `${BASE}college-logos/${s.espn}.png` : null);
export const findSchool = (name) => { for (const d of DIVISIONS) for (const list of Object.values(d.conferences)) { const s = list.find((x) => x.name === name); if (s) return s; } return null; };
