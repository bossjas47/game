// Names, tips and skill icons of the six legends.
Object.assign(INFO,{
 erlang:{n:'เอ้อร์หลางเสิน',s:'เอ้อร์หลาง',t:'เทพสงครามสามเนตร',c1:'#6aa8ff',c2:'#f4f8ff',v:'er_',ult:'เนตรที่สามพิพากษาสวรรค์',d:'หอกสามง่าม ยิงเนตร สั่งสุนัขสวรรค์',sp:'ศึกคู่เซี่ยวเทียน',spd:'สุนัขสวรรค์พุ่งกัดศัตรูเองทุก 1.5 วินาที 6 วินาที',win:[],lose:[],tip:'ยิงเนตรได้ไกลและไว แต่ท่าใหญ่ทิ้งช่องให้สวน'},
 baishe:{n:'ไป๋ซู่เจิน',t:'นางพญางูขาว',c1:'#4ae0b0',c2:'#f4fffa',v:'bs_',ult:'มหาอุทกกลืนสวรรค์',d:'กระบี่ไว งูรัด พิษกัดกร่อน',sp:'พิษพันปี',spd:'ทุกหมัดสะสมพิษ ยิ่งซ้อนยิ่งแรง 6 วินาที',win:[],lose:[],tip:'งูขาวรัดแล้วต่อคอมโบได้ฟรี พิษกัดต่อเอง แต่ต้องเข้าใกล้'},
 niumo:{n:'ราชาปีศาจกระทิง',s:'ราชากระทิง',t:'เจ้าภูเขาเปลวเพลิง',c1:'#ff5a1a',c2:'#ffd87a',v:'nm_',ult:'ภูเขาเปลวเพลิงปะทุ',d:'ตัวใหญ่ ตีหนักที่สุด พุ่งชนมีเกราะ',sp:'กายามหากระทิง',spd:'ตัวใหญ่ขึ้น แรงขึ้น หมัดเบาตีไม่สะดุ้ง 6 วินาที',win:[],lose:[],tip:'หมัดเดียวเจ็บ แต่ช้า ตัวใหญ่โดนง่าย'},
 zhong:{n:'จงขุย',t:'ตุลาการปราบผี',c1:'#5affb0',c2:'#f0fff4',v:'zk_',ult:'เปิดประตูยมโลก',d:'ปล่อยผีไล่ล่า ดูดพลัง ลงบัญชีแค้น',sp:'บัญชีวิญญาณ',spd:'จดดาเมจไว้ 6 วินาที แล้วระเบิดซ้ำ 30%',win:[],lose:[],tip:'ผีไล่ตามศัตรูเอง ใช้บังหน้าแล้วเข้าทำ ถ้าโดนตีก่อนปล่อยผีจะเสียจังหวะ'}
});
INFO.lian.ult='บัวบรรลัยกัลป์หกศาสตรา';INFO.heng.ult='พลองหมื่นจั้งถล่มฟ้า';
for(const k in INFO)if(!INFO[k].pal)INFO[k].pal=pal(INFO[k].c1,INFO[k].c2);
ORDER.push('erlang','baishe','niumo','zhong');
Object.assign(POB,{erlang:'#1c3a7a',baishe:'#14604a',niumo:'#6a1810',zhong:'#1a4a40'});
Object.assign(ICON,{
 erlang:{s1:'<path d="M3 16c4-6 14-6 18 0-4 6-14 6-18 0zM12 13v6M21 16h9M24 12l5-2M24 20l5 2"/>',s2:'<path d="M4 24c2-6 5-8 9-8l3-6 3 3 6 1 2 4-6 1-3 4v5M9 18v9M4 24l-1-4"/>',s3:'<path d="M20 3 13 16h5l-7 13M3 28l6-9 4 9M19 28l5-11 6 11"/>',sp:'<path d="M7 22c0-7 4-10 9-10s9 3 9 10l-4 5H11zM9 12 6 5l6 4M23 12l3-7-6 4M12 19v.1M20 19v.1M14 24h4"/>'},
 baishe:{s1:'<path d="M4 25c4 4 9 1 7-4s2-9 7-7 2 8 6 7 5-7 0-9l-5-1M19 11l-3-3M19 11l-4 1"/>',s2:'<path d="M12 28V15M20 28V15M16 28V9M16 9c-4-1-5-4-5-6M16 9c4-1 5-4 5-6M12 15c-4 0-6-2-7-5M20 15c4 0 6-2 7-5M5 28h22"/>',s3:'<path d="M4 9c8-6 18-4 24 4M4 17c8-5 15-4 21 3M6 25c5-3 9-3 14 1M24 7l4 6-6 1"/>',sp:'<path d="M16 3c5 7 9 11 9 16a9 9 0 0 1-18 0c0-5 4-9 9-16zM13 18v.1M19 18v.1M12 23c3-2 5-2 8 0"/>'},
 niumo:{s1:'<path d="M3 9c2 6 6 7 10 7v6l4 5 4-5v-6c4 0 8-1 10-7M14 20v.1M20 20v.1"/>',s2:'<path d="M6 28c0-8 2-13 8-16M14 12l-6 1M14 12l-1 6M19 22c5-3 7-9 6-18M25 4l-4 5M25 4l3 5"/>',s3:'<path d="M12 3v10l-3 5h14l-3-5V3M4 28l4-5 4 5 4-6 4 6 4-5 4 5"/>',sp:'<path d="M4 6c1 5 4 7 8 7M28 6c-1 5-4 7-8 7M12 13h8l2 8-6 8-6-8zM13 18v.1M19 18v.1M14 25h4"/>'},
 zhong:{s1:'<path d="M8 27V15a7 7 0 0 1 14 0v12l-3-3-2 3-2-3-3 3-2-3zM12 15v.1M18 15v.1M26 8l3-3M27 13h4"/>',s2:'<path d="M9 29v-9L5 14l2-1 3 4V8c0-2 3-2 3 0v6-9c0-2 3-2 3 0v9-7c0-2 3-2 3 0v8-5c0-2 3-2 3 0v9l-3 6v4M3 29h26"/>',s3:'<path d="M16 3v18M12 17l4 4 4-4M6 8v9M4 15l2 2 2-2M26 8v9M24 15l2 2 2-2M5 28h22M12 7h8"/>',sp:'<path d="M7 4h15l4 4v20H7zM12 11h9M12 16h9M12 21h5M22 4v4h4M3 9h4M3 23h4"/>'}
});
// soldiers of the tower hand over more names now; older players get what they already passed
Object.assign(UNLOCK_CH,{8:'baishe',18:'erlang',48:'niumo',80:'zhong'});
{const fl=[12,22,28,42,48,58,64,72,78,86,94,102,108,116,124,132,139,146,155,165,175,185,195,199],o=['houyi','change','baishe','erlang','niumo','zhong'];fl.forEach((f,i)=>{if(!GONE[o[i%6]])UNLOCK_SK[f]=[o[i%6],1+Math.floor(i/6)]})}
PRO.catch_=function(){const d=this.d;for(const k in UNLOCK_CH)if(+k<=d.fl&&!d.ch.includes(UNLOCK_CH[k]))d.ch.push(UNLOCK_CH[k]);for(const k in UNLOCK_SK)if(+k<=d.fl){const[c,i]=UNLOCK_SK[k];if(!(d.sk[c]||[]).includes(i))(d.sk[c]=d.sk[c]||[]).push(i)}};
{const o=PRO.load;PRO.load=function(){o.call(this);this.catch_()};PRO.catch_()}
// damage trims from the bot-versus-bot tables
{const T={lian:1,heng:1.04,tang:.9,wujing:.97,erlang:1.045,baishe:1.035,zhong:.955,niumo:1.02};for(const k in T)CH[k].pm=T[k]}
// who tends to beat whom, measured over 130 fights per pair
{const T={lian:['heng wujing','aobing niumo'],heng:['wujing','lian'],tang:['zhong','wujing'],bajie:['wujing niumo','zhong'],wujing:['niumo','bajie lian'],aobing:['lian heng','zhong'],erlang:['wujing','niumo tang'],baishe:['niumo','aobing'],niumo:['lian erlang','wujing'],zhong:['heng aobing','tang wujing']};for(const k in T){INFO[k].win=T[k][0].split(' ');INFO[k].lose=T[k][1].split(' ')}}
