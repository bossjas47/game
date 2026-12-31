// ข้อมูลลีก สโมสร ชาติ (รายชื่อทีมตามฤดูกาล 2026/27) — ค่าพลังทีมเป็นค่าประเมินของเกม
// รูปแบบ: ชื่อ|พลังทีม|สีหลัก|สีรอง|ลายเสื้อ (p เรียบ, s ลายตั้ง, h ลายขวาง, v ครึ่งซีก, d สายสะพาย)
const LG = {
  ENG:{n:'พรีเมียร์ลีก',ct:'อังกฤษ',pr:100,mo:1.35,wg:1.1,low:'EN2',rel:3,cup:'เอฟเอ คัพ',cf:'UEFA',sl:[5,2,1],top:25},
  ESP:{n:'ลาลีกา',ct:'สเปน',pr:95,mo:1,wg:.85,low:'ES2',rel:3,cup:'โกปา เดล เรย์',cf:'UEFA',sl:[5,2,1],top:26},
  GER:{n:'บุนเดสลีกา',ct:'เยอรมนี',pr:90,mo:.85,wg:.8,low:'DE2',rel:2,cup:'เดเอฟเบ โพคาล',cf:'UEFA',sl:[4,2,1],top:26},
  ITA:{n:'เซเรีย อา',ct:'อิตาลี',pr:90,mo:.85,wg:.75,low:'IT2',rel:3,cup:'โคปปา อิตาเลีย',cf:'UEFA',sl:[4,2,1],top:23},
  FRA:{n:'ลีกเอิง',ct:'ฝรั่งเศส',pr:84,mo:.7,wg:.6,low:'FR2',rel:2,cup:'กุป เดอ ฟรองซ์',cf:'UEFA',sl:[3,2,1],top:23},
  POR:{n:'ลีกา โปรตุเกส',ct:'โปรตุเกส',pr:74,mo:.65,wg:.35,rel:2,cup:'ตาซา เด โปรตุกัล',cf:'UEFA',sl:[2,2,1],top:24},
  NED:{n:'เอเรดิวิซี่',ct:'เนเธอร์แลนด์',pr:74,mo:.55,wg:.35,rel:2,cup:'เคเอ็นวีบี คัพ',cf:'UEFA',sl:[2,2,1],top:23},
  EN2:{n:'แชมเปี้ยนชิพ',ct:'อังกฤษ',pr:70,mo:.8,wg:.55,up:'ENG',rel:3,cup:'เอฟเอ คัพ',cf:'UEFA',sl:[0,0,0],top:22},
  ES2:{n:'ลาลีกา 2',ct:'สเปน',pr:60,mo:.4,wg:.25,up:'ESP',rel:3,cup:'โกปา เดล เรย์',cf:'UEFA',sl:[0,0,0],top:21},
  DE2:{n:'บุนเดสลีกา 2',ct:'เยอรมนี',pr:62,mo:.45,wg:.3,up:'GER',rel:2,cup:'เดเอฟเบ โพคาล',cf:'UEFA',sl:[0,0,0],top:19},
  IT2:{n:'เซเรีย บี',ct:'อิตาลี',pr:60,mo:.4,wg:.25,up:'ITA',rel:3,cup:'โคปปา อิตาเลีย',cf:'UEFA',sl:[0,0,0],top:18},
  FR2:{n:'ลีกเดอซ์',ct:'ฝรั่งเศส',pr:58,mo:.35,wg:.22,up:'FRA',rel:2,cup:'กุป เดอ ฟรองซ์',cf:'UEFA',sl:[0,0,0],top:19},
  THA:{n:'ไทยลีก 1',ct:'ไทย',pr:44,mo:.4,wg:.25,rel:3,cup:'เอฟเอ คัพ (ไทย)',cf:'AFC',sl:[2,1,0],top:20},
  JPN:{n:'เจลีก',ct:'ญี่ปุ่น',pr:60,mo:.5,wg:.3,rel:3,cup:'เอ็มเพอเรอร์ส คัพ',cf:'AFC',sl:[3,2,0],top:20},
  KSA:{n:'ซาอุดี โปรลีก',ct:'ซาอุดีอาระเบีย',pr:66,mo:1.7,wg:2.2,rel:3,cup:'คิงส์ คัพ',cf:'AFC',sl:[3,1,0],top:27},
  MLS:{n:'เมเจอร์ลีก ซอคเกอร์',ct:'สหรัฐฯ/แคนาดา',pr:62,mo:.7,wg:.7,rel:0,max:34,cup:'ยูเอส โอเพ่น คัพ',cf:'CON',sl:[5,0,0],top:23}
};
const RAW = {
ENG:`Arsenal|88|e2001a|ffffff
Manchester City|87|6cabdd|ffffff
Manchester United|84|da020e|111111
Aston Villa|83|7a003c|95bfe5
Liverpool|86|c8102e|f6eb61
Bournemouth|80|da291c|111111|s
Sunderland|80|eb172b|ffffff|s
Brighton|80|0057b8|ffffff|s
Crystal Palace|80|1b458f|c4122e|s
Chelsea|84|034694|ffffff
Newcastle United|82|241f20|ffffff|s
Tottenham Hotspur|81|ffffff|132257
Nottingham Forest|79|dd0000|ffffff
Everton|79|003399|ffffff
Brentford|79|e30613|ffffff|s
Fulham|79|ffffff|111111
Leeds United|78|ffffff|1d428a
Coventry City|75|59cbe8|ffffff
Ipswich Town|75|0044a9|ffffff
Hull City|73|f5a12d|111111|s`,
EN2:`West Ham United|77|7a263a|1bb1e7
Wolverhampton|75|fdb913|231f20
Burnley|75|6c1d45|99d6ea
Southampton|74|d71920|ffffff|s
Middlesbrough|73|e11b22|ffffff
Norwich City|72|fff200|00a650
Sheffield United|72|ee2737|ffffff|s
Millwall|71|001d5e|ffffff
Birmingham City|72|0000ff|ffffff
Wrexham|71|c8102e|ffffff
Derby County|69|ffffff|111111
West Bromwich Albion|70|122f67|ffffff|s
Watford|69|fbee23|111111
Stoke City|69|e03a3e|ffffff|s
Swansea City|69|ffffff|111111
Bristol City|69|e21a23|ffffff
Queens Park Rangers|68|1d5ba4|ffffff|h
Blackburn Rovers|68|009ee0|ffffff|v
Cardiff City|67|0070b5|ffffff
Portsmouth|67|001489|ffffff
Preston North End|67|ffffff|10214b
Charlton Athletic|66|d4021d|ffffff
Bolton Wanderers|66|ffffff|10214b
Lincoln City|65|d2122e|ffffff|s`,
ESP:`Barcelona|88|a50044|004d98|s
Real Madrid|88|ffffff|febe10
Atlético Madrid|85|cb3524|ffffff|s
Villarreal|82|ffe667|005187
Real Betis|81|00954c|ffffff|s
Athletic Club|81|ee2523|ffffff|s
Real Sociedad|79|0067b1|ffffff|s
Celta Vigo|79|8ac3ee|ffffff
Getafe|76|004fa3|ffffff
Rayo Vallecano|77|ffffff|e53027|d
Valencia|77|ffffff|111111
Espanyol|77|007fc8|ffffff|s
Osasuna|77|d91a21|0a346f
Sevilla|77|ffffff|d4021d
Alavés|75|0761af|ffffff|s
Levante|74|004d98|b4053f|s
Elche|75|ffffff|05642c
Racing Santander|74|ffffff|00753c
Deportivo La Coruña|74|0e6cb5|ffffff|s
Málaga|73|3aa0dc|ffffff|s`,
ES2:`Girona|76|cd2534|ffffff|s
Mallorca|75|e20613|111111
Real Oviedo|72|0047ab|ffffff
Almería|72|ee1119|ffffff|s
Las Palmas|72|ffe400|1863db
Castellón|69|ffffff|111111|s
Burgos|68|ffffff|111111
Eibar|69|a50044|004d98|s
Sporting Gijón|68|d5001c|ffffff|s
Valladolid|69|921b88|ffffff|s
Granada|68|c31632|ffffff|h
Leganés|69|ffffff|0a4b9d|s
Cádiz|68|ffe400|0045a7
Córdoba|67|00945e|ffffff|s
Albacete|66|ffffff|c8102e
Andorra|66|ffd700|0032a0
Tenerife|66|ffffff|0e4c97
Ceuta|64|ffffff|111111
Sabadell|64|0a5cab|ffffff|v
Eldense|63|0b2a6b|c4122e|s
Real Sociedad B|65|0067b1|ffffff|s
Celta Fortuna|65|8ac3ee|ffffff`,
GER:`Bayern München|89|dc052d|ffffff
Borussia Dortmund|84|fde100|111111
RB Leipzig|83|ffffff|dd0741
VfB Stuttgart|82|ffffff|e32219|h
Bayer Leverkusen|83|e32221|111111
TSG Hoffenheim|80|1961b5|ffffff
SC Freiburg|79|fd1220|111111
Eintracht Frankfurt|80|111111|e1000f|s
Mainz 05|77|ed1c24|ffffff
Augsburg|77|ffffff|ba3733
Union Berlin|76|eb1923|ffffff
Gladbach|77|ffffff|111111
Werder Bremen|76|1d9053|ffffff
Hamburger SV|76|ffffff|0a3f86
1. FC Köln|76|ffffff|ed1c24
Schalke 04|74|004d9d|ffffff
SV Elversberg|72|ffffff|111111
SC Paderborn|72|005ca8|111111`,
DE2:`VfL Wolfsburg|75|65b32e|ffffff
1. FC Heidenheim|72|e2001a|003f87
FC St. Pauli|73|624839|ffffff
Hannover 96|71|d50000|111111
Hertha BSC|70|005ca9|ffffff|s
VfL Bochum|69|005ca9|ffffff
1. FC Nürnberg|68|9b1c31|ffffff
1. FC Kaiserslautern|69|c8102e|ffffff
Darmstadt 98|69|004e9e|ffffff
Karlsruher SC|67|0061aa|ffffff
Holstein Kiel|68|0061a1|ffffff
Dynamo Dresden|67|fdd100|7a1e2c
Arminia Bielefeld|67|004e95|ffffff
Greuther Fürth|66|ffffff|009932|h
1. FC Magdeburg|66|005ca9|ffffff
Eintracht Braunschweig|65|ffe000|004e95
VfL Osnabrück|64|63157a|ffffff
Energie Cottbus|64|e30613|ffffff`,
ITA:`Inter|87|0068a8|111111|s
Napoli|85|12a0d7|ffffff
AC Milan|84|fb090b|111111|s
Juventus|84|ffffff|111111|s
AS Roma|83|8e1f2f|f0bc42
Como|82|1e4fa3|ffffff
Atalanta|82|1e71b8|111111|s
Bologna|80|a21c26|1a2f48|s
Lazio|79|87d8f7|ffffff
Fiorentina|79|482e92|ffffff
Torino|77|8a1e03|ffffff
Udinese|77|ffffff|111111|s
Sassuolo|76|00a752|111111|s
Genoa|76|ad1919|00285e|v
Parma|75|ffffff|111111
Cagliari|75|ad002a|002350|v
Lecce|74|ffed00|db2f23|s
Venezia|74|111111|ff6900
Monza|73|e4002b|ffffff
Frosinone|73|ffe000|0055a5`,
IT2:`Cremonese|73|e3001b|a7a9ac|s
Hellas Verona|72|002f6c|ffe500
Pisa|72|0a1d56|111111|s
Palermo|72|f6a6c1|111111
Empoli|69|00579c|ffffff
Sampdoria|68|1b5497|ffffff|h
Cesena|68|ffffff|111111
Catanzaro|68|c8102e|ffe000|s
Modena|68|ffdd00|1b3c8c
Juve Stabia|66|ffe000|00285e|s
Südtirol|66|ffffff|c8102e
Avellino|66|00843d|ffffff
Mantova|65|ffffff|c8102e|d
Carrarese|65|0067b1|ffffff
Padova|65|ffffff|c8102e
Virtus Entella|64|009fe3|ffffff
Vicenza|66|ffffff|c8102e|s
Benevento|66|c8102e|ffe000|s
Ascoli|64|ffffff|111111|s
Arezzo|63|7a1e2c|ffffff`,
FRA:`Paris Saint-Germain|90|004170|da291c
RC Lens|81|ee2223|ffe100|s
Lille|81|e01e13|1c2c5b
Lyon|81|ffffff|da291c
Marseille|82|ffffff|2faee0
Rennes|80|e13327|111111
Monaco|81|e51b22|ffffff|d
Strasbourg|80|009fe3|ffffff
Toulouse|77|5f259f|ffffff
Paris FC|77|10214b|5bc2e7
Nice|77|e4002b|111111|s
Brest|75|ed1c24|ffffff
Lorient|75|f58113|111111
Auxerre|73|ffffff|0a4b9d
Angers|73|111111|ffffff|s
Le Havre|73|79bde8|10214b
Troyes|72|0a67b2|ffffff
Le Mans|70|c8102e|ffd100|s`,
FR2:`Nantes|73|fcd405|00843d
Metz|71|6e0f12|ffffff
Saint-Étienne|72|009639|ffffff
Reims|71|ee2223|ffffff
Montpellier|70|10214b|f58113
Red Star|68|00843d|ffffff
Guingamp|67|ee2223|111111
Clermont|67|b50e12|1e4fa3
Dunkerque|67|10214b|ffffff
Annecy|66|e4002b|ffffff
Rodez|66|f5b800|7a1e2c
Pau|65|ffe000|0a4b9d
Grenoble|66|0a4b9d|ffffff
Laval|65|ff6a13|111111
Nancy|65|ffffff|c8102e
Dijon|64|d50032|ffffff
Sochaux|65|ffd500|10214b
Boulogne|63|c8102e|111111|s`,
POR:`FC Porto|83|00428c|ffffff|s
Sporting CP|84|008057|ffffff|h
Benfica|82|e30613|ffffff
Braga|79|dc0814|ffffff
Famalicão|75|ffffff|0a4b9d
Gil Vicente|74|e30613|0a3f86
Vitória de Guimarães|74|ffffff|111111
Moreirense|72|00843d|ffffff
Estoril|72|ffe000|0a4b9d
Santa Clara|71|c8102e|ffffff
Arouca|71|ffe000|0a4b9d
Rio Ave|71|00843d|ffffff|s
Alverca|70|c8102e|0a4b9d
Nacional|69|ffffff|111111|s
Estrela da Amadora|69|c8102e|00843d|h
Casa Pia|69|111111|ffffff
Marítimo|69|00843d|c8102e|s
Académico de Viseu|67|111111|ffffff`,
NED:`PSV Eindhoven|82|ed1c24|ffffff|s
Feyenoord|80|e30613|ffffff|v
Ajax|79|ffffff|d2122e
NEC Nijmegen|77|d2122e|00843d
FC Twente|77|e30613|ffffff
AZ Alkmaar|77|e30613|ffffff
FC Utrecht|75|e30613|ffffff
Heerenveen|73|0a4b9d|ffffff|s
FC Groningen|73|00843d|ffffff
Sparta Rotterdam|71|e30613|ffffff|s
Go Ahead Eagles|71|e30613|ffdd00
Fortuna Sittard|70|ffe000|00843d
PEC Zwolle|69|0a4b9d|ffffff
Excelsior|68|111111|e30613|s
Telstar|68|ffffff|10214b
ADO Den Haag|69|ffe000|00843d
Cambuur|68|ffe000|0a4b9d
Willem II|67|e30613|0a3f86|h`,
THA:`บุรีรัมย์ ยูไนเต็ด|71|10214b|c8102e
การท่าเรือ เอฟซี|67|f36f21|10214b|s
ราชบุรี เอฟซี|66|f36f21|111111
บีจี ปทุม ยูไนเต็ด|67|0a4b9d|79bde8
ทรู แบงค็อก ยูไนเต็ด|67|c8102e|111111
พีที ประจวบ เอฟซี|62|f58113|111111
ชลบุรี เอฟซี|61|0067b1|ffffff
สิงห์ เชียงราย ยูไนเต็ด|61|f58113|111111
ลำพูน วอริเออร์|61|00843d|111111
อุทัยธานี เอฟซี|60|7a1e2c|ffd100
ระยอง เอฟซี|60|c8102e|10214b
อยุธยา ยูไนเต็ด|60|c8102e|ffffff
สุโขทัย เอฟซี|59|c8102e|f58113
ปัตตานี เอฟซี|58|ffe000|00843d
ศรีสะเกษ ยูไนเต็ด|57|f58113|ffffff
ราษีไศล ยูไนเต็ด|57|5f259f|ffffff`,
JPN:`Kashima Antlers|74|b8193f|10214b
Kashiwa Reysol|73|ffe000|111111
Vissel Kobe|74|a01e35|ffffff
Sanfrecce Hiroshima|74|5f259f|ffffff
Kyoto Sanga|72|7a1e6c|ffffff
FC Machida Zelvia|73|10214b|5bc2e7
Kawasaki Frontale|73|2aa8e0|111111
Urawa Red Diamonds|73|e30613|111111
Gamba Osaka|72|0a4b9d|111111|s
Cerezo Osaka|72|e5007f|10214b
FC Tokyo|71|0a4b9d|c8102e|s
Yokohama F. Marinos|71|0a4b9d|c8102e
Nagoya Grampus|71|da291c|f58113
Avispa Fukuoka|69|10214b|a7a9ac
Fagiano Okayama|69|8a1538|10214b
Shimizu S-Pulse|69|ff9e1b|10214b
Tokyo Verdy|69|00843d|ffffff
JEF United Chiba|68|ffe000|00843d
V-Varen Nagasaki|68|0a4b9d|f58113
Mito HollyHock|67|1b3c8c|ffffff`,
KSA:`Al-Hilal|82|0a4b9d|ffffff
Al-Nassr|81|ffd200|0a3f86
Al-Ahli|80|00843d|ffffff
Al-Ittihad|79|ffd200|111111|s
Al-Qadsiah|79|c8102e|ffd200
Neom SC|76|0fb5ae|10214b
Al-Ettifaq|74|00843d|c8102e
Al-Taawoun|72|ffd200|0a3f86
Al-Diriyah|72|7a4a2a|ffffff
Al-Shabab|72|ffffff|111111
Al-Khaleej|70|ffd200|00843d
Al-Fateh|70|0a4b9d|00843d
Al-Fayha|69|f58113|0a4b9d
Al-Kholood|68|ffffff|111111
Al-Hazem|68|c8102e|ffd200
Al-Riyadh|67|c8102e|111111
Abha|67|79bde8|ffffff
Al-Faisaly|67|7a1e2c|ffffff`,
MLS:`Inter Miami|76|f7b5cd|111111
LAFC|75|111111|c39e6d
Vancouver Whitecaps|74|ffffff|10214b
Philadelphia Union|73|10214b|b19b69
FC Cincinnati|74|f05323|10214b
San Diego FC|73|10214b|e4002b
Seattle Sounders|73|5d9741|005595
Columbus Crew|73|ffe000|111111
LA Galaxy|72|ffffff|10214b|d
New York City FC|72|6cabdd|10214b
Minnesota United|72|3a3a3a|8cd2f4
Orlando City|71|5f259f|ffd200
Charlotte FC|71|1a85c8|111111
Nashville SC|71|ece83a|1f1646
Portland Timbers|70|00482b|ebe72b
New York Red Bulls|71|ffffff|e30613
Chicago Fire|71|c8102e|10214b
Atlanta United|71|80000b|111111|s
Austin FC|69|00b140|111111|s
FC Dallas|69|e81f3e|10214b|h
Real Salt Lake|69|b30838|013a81
Colorado Rapids|69|8a2432|8bb8e8
Houston Dynamo|69|ff6b00|111111
Toronto FC|68|b81137|a7a9ac
New England Revolution|68|10214b|c8102e
San Jose Earthquakes|69|0067b1|111111
St. Louis City|69|e11b4c|10214b
D.C. United|67|111111|e30613
CF Montréal|67|003da5|111111|s
Sporting Kansas City|67|91b0d5|10214b`
};
// ทีมนอกลีกที่รอเลื่อนชั้น
const RAWP = {
EN2:`Leicester City|68|003090|fdbe11
Sheffield Wednesday|64|0a4b9d|ffffff|s
Oxford United|65|ffe000|10214b
Luton Town|65|f78f1e|10214b
Huddersfield Town|65|0e63ad|ffffff|s
Plymouth Argyle|64|00483c|ffffff`,
ES2:`Zaragoza|66|ffffff|0a4b9d
Huesca|66|0a4b9d|a50044|s
Mirandés|65|c8102e|111111
Cultural Leonesa|64|ffffff|c8102e`,
DE2:`Fortuna Düsseldorf|67|e30613|ffffff
Preußen Münster|65|00843d|111111
Hansa Rostock|65|0a67b2|ffffff
1860 München|64|6cabdd|ffffff`,
IT2:`Bari|66|ffffff|c8102e
Spezia|67|ffffff|111111
Reggiana|65|7a1e2c|ffffff
Pescara|65|79bde8|ffffff|s`,
FR2:`Bastia|65|0a4b9d|ffffff
Amiens|65|ffffff|111111
Caen|64|0a4b9d|c8102e|s
Orléans|63|ffe000|c8102e`,
POR:`Tondela|68|ffe000|00843d
AVS|67|c8102e|ffffff
Farense|67|ffffff|111111
Torreense|67|7a1e2c|0a4b9d
Chaves|67|0a4b9d|c8102e|s`,
NED:`Heracles Almelo|68|111111|ffffff|s
NAC Breda|68|ffe000|111111
FC Volendam|67|f58113|ffffff
Almere City|66|e30613|111111
De Graafschap|66|0a4b9d|ffffff|h`,
THA:`เมืองทอง ยูไนเต็ด|61|c8102e|111111
นครราชสีมา เอฟซี|59|f58113|111111
กาญจนบุรี พาวเวอร์|58|00843d|ffffff
ขอนแก่น ยูไนเต็ด|57|7a1e2c|ffffff
หนองบัว พิชญ|57|10214b|ffffff
นครปฐม ยูไนเต็ด|57|0a4b9d|ffffff`,
JPN:`Albirex Niigata|68|f58113|0a4b9d
Shonan Bellmare|68|5fbf4a|0a4b9d
Yokohama FC|67|79bde8|ffffff
Vegalta Sendai|67|ffd200|0a4b9d
Jubilo Iwata|67|79bde8|ffffff
Sagan Tosu|67|2aa8e0|f7b5cd`,
KSA:`Damac|68|c8102e|ffd200
Al-Okhdood|66|0a4b9d|ffffff
Al-Najma|65|00843d|ffffff
Al-Raed|66|c8102e|111111
Al-Wehda|66|c8102e|ffffff`
};
// คู่แข่งในถ้วยทวีปจากลีกที่ไม่ได้จำลอง
const RAWG = {
UEFA:`Galatasaray|81|a90432|fdb912|v
Fenerbahçe|79|10214b|ffed00|s
Beşiktaş|76|111111|ffffff
Club Brugge|77|0a4b9d|111111|s
Union Saint-Gilloise|76|ffe000|0a4b9d
Celtic|75|018749|ffffff|h
Rangers|74|1b458f|ffffff
Olympiacos|77|d2122e|ffffff|s
PAOK|75|111111|ffffff|s
AEK Athens|75|ffe000|111111
Shakhtar Donetsk|76|f58113|111111|s
Red Bull Salzburg|74|ffffff|d2122e
FC København|75|ffffff|0a4b9d
Bodø/Glimt|76|ffe000|111111
Slavia Praha|76|ffffff|d2122e|v
Crvena zvezda|75|d2122e|ffffff|s
Dinamo Zagreb|74|0a4b9d|ffffff
FC Basel|73|d2122e|0a4b9d|v
Ferencváros|74|00843d|ffffff
Lech Poznań|73|0a4b9d|ffffff`,
AFC:`Al-Sadd|72|ffffff|111111
Al-Ain|72|5f259f|ffffff
Al-Duhail|71|c8102e|ffffff
Shabab Al-Ahli|72|c8102e|00843d
Johor Darul Ta'zim|71|10214b|c8102e
Ulsan HD|71|0a4b9d|ffd200
Jeonbuk Hyundai Motors|72|00843d|ffd200
FC Seoul|70|c8102e|111111|s
Shanghai Port|71|c8102e|ffffff
Shandong Taishan|69|f58113|10214b
Melbourne City|67|79bde8|ffffff
Lion City Sailors|64|79bde8|10214b
Cong An Hanoi|64|c8102e|ffd200`,
CON:`Club América|75|ffe000|10214b
Tigres UANL|75|ffd200|0a4b9d
Monterrey|74|10214b|ffffff|s
Cruz Azul|75|0a4b9d|ffffff
Toluca|75|c8102e|ffffff
Pachuca|72|0a4b9d|ffffff|s
Alajuelense|66|c8102e|111111|s
Olimpia|65|ffffff|0a4b9d`
};
const CL = []; // สโมสรทั้งหมด index = id
const BASEL = {}, BASEP = {}, GUEST = {};
{
  const add = (txt, lg) => txt.split('\n').map(l => {
    const [n, s, c1, c2, k] = l.split('|');
    CL.push({ id: CL.length, n, s: +s, c1: '#' + c1, c2: '#' + c2, k: k || 'p', o: lg });
    return CL.length - 1;
  });
  for (const k in RAW) BASEL[k] = add(RAW[k], k);
  for (const k in RAWP) BASEP[k] = add(RAWP[k], k);
  for (const k in RAWG) GUEST[k] = add(RAWG[k], 'G');
}
const byName = n => CL.findIndex(c => c.n === n);
const RESERVE = [byName('Real Sociedad B'), byName('Celta Fortuna')];
// ทีมถ้วยทวีปฤดูกาลแรก
const CONT0 = {
  UCL: ['Arsenal','Manchester City','Manchester United','Aston Villa','Liverpool','Barcelona','Real Madrid','Atlético Madrid','Villarreal','Real Betis','Bayern München','Borussia Dortmund','RB Leipzig','VfB Stuttgart','Inter','Napoli','AS Roma','Como','Paris Saint-Germain','RC Lens','Lille','FC Porto','Sporting CP','PSV Eindhoven'].map(byName),
  UEL: ['Bournemouth','Sunderland','Crystal Palace','Celta Vigo','Real Sociedad','Bayer Leverkusen','TSG Hoffenheim','AC Milan','Juventus','Lyon','Marseille','Rennes','Benfica','Feyenoord','NEC Nijmegen'].map(byName),
  UECL: ['Brighton','Getafe','SC Freiburg','Atalanta','Monaco','Braga','FC Twente','Ajax'].map(byName),
  ACLE: ['บุรีรัมย์ ยูไนเต็ด','การท่าเรือ เอฟซี','ราชบุรี เอฟซี','Kashima Antlers','Kashiwa Reysol','Vissel Kobe','Al-Hilal','Al-Nassr','Al-Ahli','Al-Qadsiah'].map(byName),
  ACL2: ['บีจี ปทุม ยูไนเต็ด','Gamba Osaka','Kyoto Sanga','Al-Ittihad'].map(byName),
  CCC: ['Inter Miami','LAFC','Vancouver Whitecaps','FC Cincinnati','Philadelphia Union'].map(byName)
};
const CONTN = { UCL:'ยูฟ่า แชมเปี้ยนส์ลีก', UEL:'ยูโรปาลีก', UECL:'คอนเฟอเรนซ์ลีก', ACLE:'เอเอฟซี แชมเปี้ยนส์ลีก อีลิท', ACL2:'เอเอฟซี แชมเปี้ยนส์ลีก ทู', CCC:'คอนคาแคฟ แชมเปี้ยนส์คัพ' };
const CONTG = { UCL:'UEFA', UEL:'UEFA', UECL:'UEFA', ACLE:'AFC', ACL2:'AFC', CCC:'CON' };
const RIV = [['Arsenal','Tottenham Hotspur'],['Manchester United','Manchester City'],['Manchester United','Liverpool'],['Manchester United','Leeds United'],['Liverpool','Everton'],['Newcastle United','Sunderland'],['Chelsea','Tottenham Hotspur'],['Chelsea','Arsenal'],['Aston Villa','Birmingham City'],['Barcelona','Real Madrid'],['Real Madrid','Atlético Madrid'],['Barcelona','Espanyol'],['Real Betis','Sevilla'],['Athletic Club','Real Sociedad'],['Celta Vigo','Deportivo La Coruña'],['Bayern München','Borussia Dortmund'],['Borussia Dortmund','Schalke 04'],['1. FC Köln','Gladbach'],['Hamburger SV','Werder Bremen'],['Inter','AC Milan'],['Inter','Juventus'],['Juventus','Torino'],['AS Roma','Lazio'],['Paris Saint-Germain','Marseille'],['Lyon','Saint-Étienne'],['Lille','RC Lens'],['FC Porto','Benfica'],['Benfica','Sporting CP'],['FC Porto','Sporting CP'],['Ajax','Feyenoord'],['Ajax','PSV Eindhoven'],['บุรีรัมย์ ยูไนเต็ด','เมืองทอง ยูไนเต็ด'],['การท่าเรือ เอฟซี','เมืองทอง ยูไนเต็ด'],['บุรีรัมย์ ยูไนเต็ด','การท่าเรือ เอฟซี'],['Gamba Osaka','Cerezo Osaka'],['Al-Hilal','Al-Nassr'],['Al-Ittihad','Al-Ahli'],['LAFC','LA Galaxy']].map(p => p.map(byName));
const isRival = (a, b) => RIV.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

// ชาติ: s พลังทีมชาติ, cf สมาพันธ์, home ลีกบ้านเกิด, eu อยู่ในสหภาพยุโรป, uk ไม่ต้องขอใบอนุญาตในอังกฤษ, as อาเซียน
const NAT = {};
`THA|ไทย|67|AFC|THA|as
VIE|เวียดนาม|66|AFC||as
IDN|อินโดนีเซีย|67|AFC||as
MAS|มาเลเซีย|64|AFC||as
SIN|สิงคโปร์|61|AFC||as
PHI|ฟิลิปปินส์|61|AFC||as
MYA|เมียนมา|58|AFC||as
CAM|กัมพูชา|57|AFC||as
LAO|ลาว|53|AFC||as
JPN|ญี่ปุ่น|80|AFC|JPN|
KOR|เกาหลีใต้|77|AFC||
CHN|จีน|66|AFC||
IND|อินเดีย|60|AFC||
AUS|ออสเตรเลีย|76|AFC||
IRN|อิหร่าน|76|AFC||
UZB|อุซเบกิสถาน|74|AFC||
KSA|ซาอุดีอาระเบีย|73|AFC|KSA|
QAT|กาตาร์|72|AFC||
IRQ|อิรัก|71|AFC||
JOR|จอร์แดน|71|AFC||
UAE|สหรัฐอาหรับเอมิเรตส์|70|AFC||
OMA|โอมาน|68|AFC||
BHR|บาห์เรน|67|AFC||
SYR|ซีเรีย|66|AFC||
PLE|ปาเลสไตน์|65|AFC||
NZL|นิวซีแลนด์|69|OFC||
ENG|อังกฤษ|87|UEFA|ENG|uk
SCO|สกอตแลนด์|77|UEFA|ENG|uk
WAL|เวลส์|75|UEFA|ENG|uk
IRL|ไอร์แลนด์|75|UEFA|ENG|uk eu
ESP|สเปน|88|UEFA|ESP|eu
GER|เยอรมนี|85|UEFA|GER|eu
ITA|อิตาลี|83|UEFA|ITA|eu
FRA|ฝรั่งเศส|88|UEFA|FRA|eu
POR|โปรตุเกส|86|UEFA|POR|eu
NED|เนเธอร์แลนด์|85|UEFA|NED|eu
BEL|เบลเยียม|83|UEFA||eu
CRO|โครเอเชีย|82|UEFA||eu
DEN|เดนมาร์ก|80|UEFA||eu
SWE|สวีเดน|79|UEFA||eu
NOR|นอร์เวย์|83|UEFA||eu
AUT|ออสเตรีย|79|UEFA||eu
SUI|สวิตเซอร์แลนด์|80|UEFA||eu
POL|โปแลนด์|77|UEFA||eu
CZE|เช็กเกีย|77|UEFA||eu
HUN|ฮังการี|76|UEFA||eu
GRE|กรีซ|77|UEFA||eu
TUR|ตุรกี|81|UEFA||
SRB|เซอร์เบีย|78|UEFA||
UKR|ยูเครน|78|UEFA||
BRA|บราซิล|86|CMB||
ARG|อาร์เจนตินา|87|CMB||
URU|อุรุกวัย|82|CMB||
COL|โคลอมเบีย|82|CMB||
ECU|เอกวาดอร์|81|CMB||
PAR|ปารากวัย|77|CMB||
VEN|เวเนซุเอลา|74|CMB||
CHI|ชิลี|74|CMB||
PER|เปรู|73|CMB||
BOL|โบลิเวีย|70|CMB||
USA|สหรัฐอเมริกา|78|CON|MLS|
MEX|เม็กซิโก|78|CON||
CAN|แคนาดา|77|CON|MLS|
PAN|ปานามา|74|CON||
CRC|คอสตาริกา|72|CON||
JAM|จาเมกา|72|CON||
HON|ฮอนดูรัส|69|CON||
HAI|เฮติ|68|CON||
MAR|โมร็อกโก|84|CAF||
SEN|เซเนกัล|82|CAF||
CIV|ไอวอรีโคสต์|80|CAF||
NGA|ไนจีเรีย|79|CAF||
ALG|แอลจีเรีย|79|CAF||
EGY|อียิปต์|78|CAF||
CMR|แคเมอรูน|76|CAF||
GHA|กานา|76|CAF||
TUN|ตูนิเซีย|75|CAF||
MLI|มาลี|75|CAF||
COD|ดีอาร์คองโก|75|CAF||
RSA|แอฟริกาใต้|73|CAF||`.split('\n').forEach(l => { const [k, n, s, cf, home, f] = l.split('|'); NAT[k] = { n, s: +s, cf, home: home || null, eu: f.includes('eu'), uk: f.includes('uk'), as: f.includes('as') }; });
// ศูนย์ฝึกเยาวชนที่ขึ้นชื่อ: ระดับ 1–5 เป็นค่าประเมินของเกม
const YD = {};
`Barcelona|5|La Masia
Real Madrid|5|La Fábrica
Athletic Club|5|Lezama
Real Sociedad|5|Zubieta
Valencia|4|Paterna
Villarreal|4|
Espanyol|4|
Ajax|5|De Toekomst
Feyenoord|4|Varkenoord
PSV Eindhoven|4|De Herdgang
AZ Alkmaar|5|
Sporting CP|5|Academia Cristiano Ronaldo
Benfica|5|Benfica Campus (Seixal)
FC Porto|4|Olival
Chelsea|5|Cobham
Arsenal|5|Hale End
Manchester City|5|City Football Academy
Manchester United|5|Carrington
Liverpool|5|Kirkby
Tottenham Hotspur|4|Hotspur Way
Southampton|5|Staplewood
Aston Villa|4|Bodymoor Heath
Everton|4|Finch Farm
West Ham United|4|Chadwell Heath
Crystal Palace|4|
Leeds United|4|Thorp Arch
Brighton|4|
Bayern München|5|FC Bayern Campus
Borussia Dortmund|5|Brackel
Schalke 04|5|Knappenschmiede
VfB Stuttgart|5|
SC Freiburg|5|Freiburger Fußballschule
TSG Hoffenheim|5|
Bayer Leverkusen|4|Kurtekotten
Mainz 05|4|
Hertha BSC|4|
Atalanta|5|Zingonia
Inter|5|
AC Milan|4|Vismara
AS Roma|5|Trigoria
Juventus|4|Vinovo
Fiorentina|4|Viola Park
Empoli|4|
Paris Saint-Germain|5|Campus PSG
Lyon|5|OL Academy
Monaco|5|
Rennes|5|
RC Lens|4|La Gaillette
Lille|4|Domaine de Luchin
Toulouse|4|
Nantes|4|La Jonelière
Le Havre|4|
Saint-Étienne|4|L'Étrat
ชลบุรี เอฟซี|4|
บุรีรัมย์ ยูไนเต็ด|4|
Gamba Osaka|4|
Tokyo Verdy|4|`.split('\n').forEach(l => { const [n, r, a] = l.split('|'), i = byName(n); if (i >= 0) YD[i] = { r: +r, a }; });
const BASQUE = byName('Athletic Club');
const POS = {
  GK:{n:'ผู้รักษาประตู',w:[.22,.28,.07,.15,.2,.08],g:0,as:.003},
  CB:{n:'เซ็นเตอร์แบ็ก',w:[.12,0,.1,.05,.45,.28],g:.045,as:.02},
  FB:{n:'แบ็กซ้าย/ขวา',w:[.25,.03,.17,.15,.28,.12],g:.03,as:.11},
  CM:{n:'มิดฟิลด์ตัวกลาง',w:[.08,.1,.35,.2,.15,.12],g:.08,as:.13},
  AM:{n:'มิดฟิลด์ตัวรุก',w:[.12,.2,.33,.28,.02,.05],g:.16,as:.21},
  W:{n:'ปีก',w:[.28,.18,.17,.32,0,.05],g:.2,as:.2},
  ST:{n:'กองหน้าตัวเป้า',w:[.2,.4,.08,.17,0,.15],g:.275,as:.09}
};
const AT = ['ความเร็ว','การยิง','การจ่าย','เลี้ยงบอล','เกมรับ','ร่างกาย'];
const ATG = ['พุ่งปัด','ปฏิกิริยา','ออกบอล','รับบอล','ยืนตำแหน่ง','ร่างกาย'];
const TILT = { // ความต่างจาก OVR ตามตำแหน่ง
  GK:[0,1,-4,0,0,0], CB:[-3,-22,-6,-9,3,3], FB:[4,-16,0,0,0,-1], CM:[-3,-4,3,1,-2,-1], AM:[0,-1,3,2,-22,-6], W:[4,-2,-2,3,-26,-7], ST:[1,3,-7,-1,-30,1]
};
const STY = {
  spd:{n:'สายสปีด',d:'เร็วจัด วิ่งฉีกแนวรับ แต่แรงปะทะน้อย',t:[5,0,-2,2,0,-4]},
  tec:{n:'สายเทคนิค',d:'บอลติดเท้า คล่องในที่แคบ',t:[0,-1,2,5,-1,-4]},
  pow:{n:'สายพลัง',d:'แข็งแกร่ง ลูกกลางอากาศเด่น',t:[-4,2,-1,-3,2,6]},
  bra:{n:'สายจอมทัพ',d:'อ่านเกมดี จ่ายบอลแม่น',t:[-2,-1,5,1,1,-2]}
};
const TRA = {
  pro:{n:'มืออาชีพ',d:'ซ้อมหนัก พัฒนาไวกว่าคนอื่นเล็กน้อย'},
  hot:{n:'เลือดร้อน',d:'ใจสู้ในเกมใหญ่ แต่โดนใบง่าย'},
  sta:{n:'ดาวหน้ากล้อง',d:'ดังไว แฟนรัก แต่ข่าวฉาวก็มาไว'},
  led:{n:'ผู้นำ',d:'โค้ชไว้ใจง่าย นิ่งในจังหวะสำคัญ'}
};
const TAL = {
  ord:{n:'เด็กธรรมดาใจสู้',d:'เพดานราว 73–80 ต้องเลือกทางเดินดี ๆ',p:[73,80],b:-2},
  gem:{n:'ดาวรุ่งแววดี',d:'เพดานราว 81–88 ไปลีกใหญ่ได้ถ้าไม่พลาด',p:[81,88],b:0},
  won:{n:'อัจฉริยะแห่งรุ่น',d:'เพดานราว 89–94 ลุ้นบัลลงดอร์',p:[89,94],b:3},
  rnd:{n:'สุ่ม ไม่บอกเพดาน',d:'เหมือนชีวิตจริง ต้องเล่นไปถึงจะรู้',p:[72,94],b:0}
};
const PRE = [
  {name:'ธาวิน ศรีอัคนี',nick:'วิน',nat:'THA',pos:'W',foot:'ซ้าย',h:174,w:66,num:17,style:'spd',trait:'pro',tal:'gem',look:{s:2,h:13,c:0,b:0,m:0,k1:'#f3f4ea',k2:'#d8433b',kk:'d',bo:'#f0c93a'},bio:'เด็กเดินสายจากศรีสะเกษ วิ่งแข่งกับมอเตอร์ไซค์ในทุ่งนาจนแมวมองจดชื่อไว้'},
  {name:'Callum Ashdown',nick:'Cal',nat:'ENG',pos:'ST',foot:'ขวา',h:187,w:80,num:9,style:'pow',trait:'hot',tal:'gem',look:{s:0,h:3,c:3,b:0,f:2,br:1,m:1,x:4,k1:'#d8433b',k2:'#17191a',kk:'s',sh:'#17191a',so:'#17191a',bo:'#f3f4ea'},bio:'ลูกช่างเหล็กเมืองเหนือ ยิง 41 ประตูในลีกเยาวชนปีเดียว แต่ก็โดนแดง 4 ใบ'},
  {name:'Kaito Shiranami',nick:'Kai',nat:'JPN',pos:'AM',foot:'ซ้าย',h:171,w:63,num:10,style:'tec',trait:'led',tal:'won',look:{s:1,h:2,c:0,b:0,f:3,e:1,k1:'#1f56b5',k2:'#f3f4ea',kk:'p',sh:'#f3f4ea',so:'#1f56b5',bo:'#d8433b'},bio:'โตมากับฟุตซอลโรงเรียน จ่ายบอลเหมือนมีตาหลัง'},
  {name:'Matteo Ferrandi',nick:'Teo',nat:'ITA',pos:'CB',foot:'ขวา',h:190,w:84,num:5,style:'bra',trait:'led',tal:'gem',look:{s:1,h:4,c:1,b:1,f:2,br:1,n:1,k1:'#17274f',k2:'#f0c93a',kk:'v',sh:'#17274f',so:'#17274f',bo:'#17191a'},bio:'กองหลังที่ชอบดูเทปเกมเก่ามากกว่าเล่นมือถือ'},
  {name:'Thiago Valadares',nick:'Titi',nat:'BRA',pos:'W',foot:'ขวา',h:176,w:69,num:11,style:'tec',trait:'sta',tal:'won',look:{s:3,h:5,c:0,b:0,f:0,e:2,m:2,x:2,k1:'#f0c93a',k2:'#2f9a52',kk:'d',sh:'#1f56b5',so:'#f3f4ea',bo:'#e36a9c',sl:1},bio:'เด็กชายหาดที่เก็บเงินค่าตั๋วเครื่องบินมาทั้งปี เพื่อไปทดสอบฝีเท้าในต่างแดน'}
];
