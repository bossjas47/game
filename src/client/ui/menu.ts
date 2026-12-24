/** หน้าแรก หน้าเข้าห้อง หน้าเลือกตัวละคร หน้าตาย และหน้าจบเกม */
import { def, T } from '../../shared/items';
import type { Look3, Options, S2C } from '../../shared/net';
import { PRESETS, presetOpt } from '../../shared/rules';
import { PROFS, SKILLS, type Skill } from '../../shared/recipes';
import { LAST, PAGES, PROOF, WHO } from '../../shared/story';
import { item, ui } from '../icons';
import { store } from '../link';
import type { App } from '../main';
import { HAIRS, SKINS, STYLES } from '../render/looks';
import { $, cls, el, esc, put, taps } from './dom';
import { pickRule, townName, townPick } from './rules';
import { havens } from './turf';

export interface Profile { name: string; prof: number; look: Look3 }
export type RoomMsg = Extract<S2C, { k: 'room' }>;
type Page = 'title' | 'room' | 'how' | 'set' | 'lobby' | 'load' | 'dead' | 'end' | '';
const hex = (n: number): string => '#' + n.toString(16).padStart(6, '0');
const NAMES = ['สมชาย', 'มะลิ', 'ต้น', 'ฟ้า', 'ก้อง', 'แนน', 'บอย', 'ปลา', 'เก่ง', 'พลอย', 'โจ้', 'ส้ม'];
export const code = (s: string): string => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
/** วิธีเล่น: หมวด (ไอคอน ชื่อ) แล้วตามด้วยหัวข้อ */
const HOW: [string, string, [string, string, string][]][] = [
  ['sun', 'เริ่มเล่น', [
    ['sun', 'เล่นแบบไหนก็ได้', 'ตอนเปิดห้องเลือกแบบเมืองได้ อิสระ บ้านไร่ เอาชีวิตรอด สนามเล่น หรือตามเนื้อเรื่อง และเลือกได้ว่าจะเริ่มในตัวอำเภอ หมู่บ้าน ริมแม่น้ำ ป่าเขา ชานเมืองของตัวจังหวัด หรือริมทะเล ระหว่างเล่นเปลี่ยนได้ตลอดที่หน้า ทีม → กติกาเมือง จะปรับซอมบี้ ผี โจร น้ำหลาก ความหิว ทีละข้อก็ได้'],
    ['hand', 'เดินและวิ่ง', 'ลากนิ้วโป้งซ้ายเพื่อเดิน ลากออกไปจนสุดวงเพื่อวิ่ง (วิ่งแล้วเสียงดังและเหนื่อย)'],
    ['target', 'ตีและยิง', 'แตะปุ่มใหญ่ทางขวา เกมเล็งตัวใกล้สุดให้เอง ลากปุ่มเพื่อเล็งเอง ปล่อยเพื่อยิงหรือโยน ยืนนิ่งสักครู่กรวยเล็งจะแคบลงและยิงแม่นขึ้น ปืนที่ไม่ล้างจะขัดลำ ให้แตะปุ่ม “กระชาก”'],
    ['dodge', 'หลบและตีหนัก', 'แตะ “หลบ” เพื่อพุ่งไปทางที่กำลังเดิน ยืนเฉยจะถอยห่างจากซอมบี้ให้เอง หลบตอนมันเงื้อแขนจะกัดไม่โดน กดปุ่มตีค้างจนวงเต็มแล้วปล่อยคือตีหนัก แรงขึ้นและล้มง่ายแต่เหนื่อยกว่า ย่องแล้วตีคือตีขา โดนซ้ำจนขาหักมันจะได้แต่ลากตัว'],
    ['grab', 'โดนซอมบี้จับ', 'แตะ “ดิ้น” รัว ๆ จนหลุด อย่าปล่อยให้มันเข้าหลังหรือรุมตอนหมดแรง เพื่อนโดนจับให้รีบเข้าไปผลัก ตีตัวที่จับ หรือแตะ “ดึงเพื่อนออก” ไม่อยากให้มีก็ปิดได้ที่กติกาเมือง'],
    ['bag', 'หาของ', 'เดินเข้าใกล้ตู้ ประตู รถ หรือศพ แล้วแตะปุ่มที่ขึ้นมา แตะของบนพื้นเพื่อหยิบ'],
    ['level', 'ความสามารถพิเศษ', 'ทำอะไรบ่อยก็เก่งเรื่องนั้น พอทักษะถึงระดับ 3, 6 และ 9 จะเลือกความสามารถพิเศษได้ระดับละหนึ่งอย่าง ปุ่ม “ร่างกาย” จะมีจุดเหลืองเมื่อมีให้เลือก เปลี่ยนใจได้วันละครั้ง ลองแบ่งกับเพื่อนว่าใครถนัดอะไร'],
    ['flag', 'เป้าหมายและหมุดของทีม', 'แตะบรรทัดใต้นาฬิกาเพื่อตั้งว่าทีมอยากทำอะไร ทุกคนเห็นตรงกัน ในแผนที่กด “ปักหมุด” แล้วตั้งชื่อที่ที่อยากจำ แตะหมุดแล้วกด “นำทาง” จะมีป้ายชี้ทางให้'],
  ]],
  ['food', 'เอาตัวรอด', [
    ['food', 'กินและดื่ม', 'กินข้าว ดื่มน้ำ และนอนพัก น้ำประปากับไฟฟ้าจะดับในไม่กี่วัน น้ำคลองต้องต้มก่อนดื่ม ไม่งั้นท้องเสีย'],
    ['blood', 'บาดแผล', 'แผลเลือดออกให้พันก่อน แล้วล้างแผลกันอักเสบ แผลลึกต้องเย็บ กระดูกหักต้องดาม แตะไอคอนใต้หลอดเลือดเพื่อดูว่าต้องทำอะไร'],
    ['wet', 'ร้อน หนาว เปียก', 'ตากฝนแล้วตัวเย็นและเป็นหวัด เสียงไอเรียกซอมบี้ ให้เช็ดตัว ผิงไฟ หรือใส่เสื้อกันฝน แดดบ่ายวิ่งนานจะเพลียแดด'],
    ['skull', 'ศพ', 'ศพที่ทิ้งไว้เกินครึ่งวันจะเน่าและทำให้คนในบ้านป่วย ลากไปทิ้ง ฝัง หรือเผา'],
    ['key', 'รถ', 'รถบางคันยางแบนหรือแบตหมด หาอะไหล่มาเปลี่ยน หรือจอดเทียบอีกคันเพื่อพ่วงแบต ดูดน้ำมันจากรถคันอื่นได้'],
    ['moon', 'ก่อนมืด', 'ตอกไม้กั้นประตูหน้าต่างให้เรียบร้อย กลางคืนซอมบี้ดุขึ้นและอาจมีสิ่งอื่นออกมา'],
    ['map', 'ออกนอกเมือง', 'นอกตัวอำเภอมีหมู่บ้าน ท่าเรือ โรงงาน ป่าเขา และค่ายทหารร้าง ขับทางหลวงไปทางตะวันออกราว 300 เมตรจะถึงตัวจังหวัด มีห้าง โรงพยาบาลใหญ่ และสถานีรถไฟ ของเยอะที่สุดและซอมบี้ก็แน่นที่สุด เหนือตัวจังหวัดเป็นเขาหิน มีเหมืองกับถ้ำที่ต้องพกไฟฉาย ใต้ตัวจังหวัดเป็นทุ่งนา หมู่บ้าน โรงงาน และสนามบินร้าง ถนนลงใต้ไปจบที่ทะเล มีรีสอร์ตกับหมู่บ้านประมง ลงเรือที่ท่าแล้วแล่นไปได้สามเกาะ ไปด้วยรถและเผื่อเวลากลับก่อนมืด หนีบนิ้วในหน้าแผนที่เพื่อย่อดูทั้งหมด'],
    ['lock', 'ของดีในที่อันตราย', 'หน้าเป้าหมายบอกว่าย่านไหนมีของดี ยิ่งอันตรายของยิ่งดี บางห้องปิดด้วยประตูเหล็ก เคาะฟังก่อนว่ามีตัวอยู่ข้างในไหม แล้วไขเงียบ ๆ ด้วยพวงกุญแจ หรือใช้ชะแลงงัดซึ่งดังไปไกล ตู้เซฟก็หมุนหารหัสหรืองัดได้ มีหูฟังแพทย์จะหมุนเร็วขึ้น ที่ไหนไม่มีใครผ่านไปราวสามวัน จะมีของกลับมาบ้าง'],
  ]],
  ['build', 'บ้านและทำมาหากิน', [
    ['build', 'สร้างและแต่งบ้าน', 'เปิดกระเป๋าแล้วกด ก่อสร้าง มีผนัง ประตู หน้าต่าง พื้น หลังคา เครื่องเรือน และของแต่งบ้าน ตู้เตียงที่มีอยู่แล้วในเมืองก็ยืนตรงหน้าแล้วแตะ “ย้าย” หรือ “ยกไปด้วย” ได้ ทาสีบ้านและเขียนป้ายเองได้ วางผิดกด “เลิกทำชิ้นล่าสุด”'],
    ['food', 'ปลูกและเลี้ยง', 'ปลูกผัก ข้าว มะละกอ มะนาว และกล้วยได้ รดน้ำใส่ปุ๋ยแล้วโตไวขึ้น จับไก่หรือเป็ดมาปล่อยใกล้เล้า ให้อาหารแล้วเก็บไข่ได้เรื่อย ๆ ป้อนควายจนเชื่องแล้วจูงไปช่วยขนของ ขุดไส้เดือนมาเกี่ยวเบ็ด หรือวางลอบทิ้งไว้ หลังฝนตกลองหาเห็ดใต้ต้นไม้ใหญ่'],
    ['sun', 'ของแห้ง ของดอง และไฟใช้เอง', 'ปลา เนื้อ และกล้วย ตากบนราวกลางแดดราวแปดชั่วโมงก็แห้ง เก็บได้ราวหนึ่งเดือน ฝนมาให้รีบเก็บ ผัก ไข่ และปลาดองในไหได้ อยู่ไกลเมืองก็ขุดบ่อบาดาลและตั้งแผงโซลาร์ใช้เองได้'],
    ['truck', 'รถพุ่มพวง', 'แวะมาราวทุกสองวันช่วงสายถึงเที่ยง ได้ยินเสียงเพลงแล้วเดินไปที่รถ ซื้อ ขาย และสั่งของล่วงหน้าได้ เงินสดหาได้ตามลิ้นชักร้านค้า ของที่เขาอยากได้วันนั้นขายได้สองเท่า ซอมบี้มาเขาจะปิดรถหลบ ช่วยกันไล่แล้วค่อยซื้อต่อ'],
  ]],
  ['bike', 'ของใช้ติดตัว', [
    ['bike', 'จักรยาน', 'มีจอดอยู่ตามเมือง หรือประกอบเองก็ได้ เงียบและไม่ใช้น้ำมัน ดันจอยเบา ๆ ปั่นได้เรื่อย ๆ ดันสุดเร็วขึ้นแต่เหนื่อย ซ้อนท้ายได้หนึ่งคน ชนซอมบี้แรง ๆ จะล้ม ตะกร้าว่างแล้วยกใส่กระเป๋าได้'],
    ['cart', 'รถเข็น', 'ขนของได้ 120 กก. ในเที่ยวเดียว แตะ “เข็นรถเข็น” แล้วเดินตามปกติ ยิ่งหนักยิ่งช้า ระหว่างเข็นวิ่งและสู้ไม่ได้ กดตีเมื่อไรตัวละครจะปล่อยมือจากรถก่อน'],
    ['swim', 'เสื้อชูชีพ', 'ใส่แล้วเดินลงน้ำได้เลย ข้ามแม่น้ำ อ่างเก็บน้ำ หรือทะเลได้โดยไม่ต้องมีเรือ แต่ช้า เปียก และหนาว เหนื่อยแล้วให้ลอยพักก่อน ใช้ของหรือสู้กลางน้ำไม่ได้'],
    ['tent', 'เต็นท์พกพา', 'กางบนพื้นโล่งตรงไหนก็นอนได้ จุสองคน กันฝนและตัวแห้ง ตื่นแล้วแตะ “เก็บเต็นท์” ใส่กระเป๋าไปต่อ ซอมบี้ที่เดินมาใกล้จะทุบเต็นท์ โดนทุบแล้วคนข้างในตื่นทันที'],
    ['litter', 'เปลหาม', 'เพื่อนล้มกลางวงให้แตะ “หามขึ้นเปล” แล้วเดินออกมาก่อนค่อยช่วย อยู่บนเปลแล้วอาการทรุดช้าลง มีอีกคนเดินขนาบข้างจะหามได้เร็วขึ้น ถึงที่ปลอดภัยแล้วแตะ “วางเปลลง”'],
    ['binocs', 'กล้องส่องทางไกล', 'กด “ส่องกล้อง” แล้วลากจอยเพื่อเลื่อนจุดที่มอง เห็นไกลขึ้นราวสองเท่า กำแพงยังบังอยู่ ระหว่างส่องเดินไม่ได้ แต่มีป้ายเตือนเมื่อซอมบี้เข้ามาใกล้ตัว'],
    ['drone', 'โดรน', 'ปล่อยจากกลางแจ้งแล้วลากจอยเพื่อบิน มองลงมาจากมุมสูงได้ไกลถึง 90 เมตร ถ่านเต็มบินได้ราวสามนาที กลางฝนหมดเร็วกว่านั้น แตะ “เรียกกลับ” แล้วมันบินกลับมาเอง ถ้าถ่านหมดกลางทางจะมีลูกศรนำไปเก็บ เสียงใบพัดล่อซอมบี้ไปอยู่ใต้โดรน'],
    ['nvg', 'กล้องมองกลางคืน', 'สวมแล้วเปิดกล้อง เห็นในที่มืดโดยไม่ต้องเปิดไฟฉายให้ซอมบี้เห็น ถ่านเต็มใช้ได้ราวหนึ่งคืน ใส่ถ่านไฟฉายเพื่อชาร์จ'],
    ['blood', 'เสื้อคลุมกลิ่นซอมบี้', 'ยืนข้างศพซอมบี้แล้วแตะ “ทาเลือดใส่เสื้อคลุม” ใส่แล้วค่อย ๆ เดินผ่านฝูงได้ อย่าวิ่ง อย่าตี และอย่าส่งเสียง ตัวกรีดร้องดมออกเสมอ ฝนกับน้ำชะกลิ่นออก มีแผลเปิดอยู่ให้พันก่อน ไม่งั้นเสี่ยงติดเชื้อ'],
    ['clock', 'นาฬิกาปลุก', 'ตั้งเวลา 10 วินาทีถึง 3 นาที นาฬิกาจะวางอยู่ตรงที่ยืน พอดังซอมบี้รอบ ๆ จะแห่ไปหาเสียงและทุบจนพัง อยากได้คืนให้ปิดก่อน'],
    ['cut', 'คีมตัดเหล็ก', 'ตัดรั้วตาข่าย ลูกกรง และแม่กุญแจได้เงียบ ๆ รั้วที่ตัดเป็นช่องแล้วซอมบี้ก็เดินผ่านได้ ประตูเหล็กยังต้องไขหรือพัง'],
    ['bomb', 'แท่งระเบิด', 'หาได้จากคลังของเหมืองและในที่อันตราย ต้องมีไฟแช็ก วางหรือขว้างแล้ววิ่งให้ห่างเกิน 5 เมตร พังกำแพง ประตูเหล็ก ตู้เซฟ และรังซอมบี้ได้ แต่ดังไปทั้งย่านจนฝูงแห่มา'],
    ['target', 'หน้าไม้', 'ยิงเงียบ ยืนนิ่งแล้วขึ้นสายให้เอง ลูกที่ไม่หักจะนอนอยู่ตรงที่ตก เดินไปเก็บกลับมาใช้ใหม่ได้ ทำลูกเพิ่มได้จากไม้กับตะปู'],
    ['spray', 'ถังดับเพลิง', 'ถือแล้วกดปุ่มตีค้างเพื่อพ่น ดับไฟได้ และทำให้ซอมบี้ที่จับเพื่อนอยู่ปล่อยมือ ตัวที่โดนผงมองไม่เห็นสามวินาที ผงหมดแล้วยังใช้ทุบได้'],
    ['dig', 'ลายแทง', 'เปิดอ่านแล้วจะมีจุดขึ้นในแผนที่ของทุกคน แตะจุดนั้นเพื่อกางแผ่นดูอีกครั้งหรือกด “นำทาง” พกจอบหรือพลั่วไปขุดตรงนั้น ของที่ฝังไว้มีตั้งแต่ทองกับเงินจนถึงปืนและยา'],
    ['guitar', 'กีตาร์', 'ถือแล้วแตะ “เล่นเพลง” เลือกได้สี่เพลง คนที่นั่งฟังใกล้ ๆ ใจสงบเร็วขึ้น ข้างกองไฟยิ่งดี มีกีตาร์สองตัวก็เล่นคลอกันได้ ขยับจอยเมื่อไรก็ลุกเดินทันที ซอมบี้แถวนั้นได้ยินด้วย'],
  ]],
  ['team', 'เล่นกับเพื่อน', [
    ['mic', 'คุยกับเพื่อน', 'แตะรูปไมค์มุมขวาบนแล้วพูดได้เลย คนที่อยู่ใกล้ได้ยินชัด ยิ่งไกลยิ่งเบา กำแพงกั้นเสียง ย่องอยู่เสียงจะไปไม่ไกล ซอมบี้ได้ยินเสียงพูดด้วย ยิ่งตะโกนยิ่งมากันเยอะ ใส่หูฟังแล้วเสียงไม่ก้อง'],
    ['radio', 'วิทยุสื่อสาร', 'หาได้ที่โรงพักและร้านซ่อมทีวี หรือประกอบเอง เปิดเครื่องในกระเป๋าแล้วแตะปุ่ม “วิทยุ” เพื่อพูดข้ามเมือง ถ่านหมดให้ใส่ถ่านไฟฉาย เสียงวิทยุทำให้ซอมบี้ใกล้คนฟังหันมาได้'],
    ['ball', 'กิจกรรมกับเพื่อน', 'เปิดหน้า ทีม แล้วแตะ กิจกรรม ท้าประลองกันโดยไม่มีใครเจ็บจริง แข่งวิ่ง ขับรถ หรือพายเรือไปให้ถึงจุดที่เลือก เตะบอลแล้วเกมนับประตูให้ เปิดเพลงจากลำโพงแล้วเต้น หรือจุดพลุ'],
    ['camera', 'ถ่ายรูป', 'เปิดหน้า ทีม แล้วแตะ ถ่ายรูป ลากนิ้วเพื่อหมุนและเงยกล้อง กางนิ้วเพื่อซูม เลือกท่าค้างไว้ได้ นัดเพื่อนมายืนทำท่าพร้อมกันก็ได้รูปหมู่ ถ่ายเสร็จบันทึกหรือส่งต่อได้เลย ระหว่างถ่ายเมืองยังเดินต่อ ถ้าโดนทำร้ายจะกลับมาที่จอเล่นทันที'],
    ['book', 'สมุดสถิติ', 'หกโมงเช้าทุกวันมีสรุปว่าเมื่อวานใครจัดการซอมบี้มากสุด ใครตายบ่อยสุด และแจกฉายาให้ทุกคน เปิดดูตัวเลขทั้งหมดได้ในหน้าทีม'],
  ]],
  ['skull', 'ภัยในเมือง', [
    ['shield', 'ยึดเมืองคืนทีละย่าน', 'แต่ละย่านมีรังซอมบี้ซ่อนอยู่ในตึกหลังหนึ่ง ฟังเสียงครางแล้วเดินหา เจอแล้วราดน้ำมัน 3 ลิตรและจุดไฟ พวกมันจะแห่มาสามระลอกระหว่างที่รังไหม้ จากนั้นตั้งด่านที่เสาป้ายเหลืองให้ครบทุกทางเข้า ย่านนั้นจะสงบ ไม่มีซอมบี้กลับเข้ามา และตั้งจุดพักทีมไว้นอนหรือเกิดใหม่ได้ ดูว่าเหลืออะไรบ้างที่แผนที่กับหน้าเป้าหมาย'],
    ['horn', 'ฝูงเร่ร่อน', 'ตั้งแต่วันที่ 2 มีฝูงใหญ่เดินตามถนน และใหญ่ขึ้นทุกวัน ใครเห็นก่อน ตำแหน่งจะขึ้นในแผนที่ของทุกคน หลบให้มันผ่านไป หรือบีบแตรรถล่อไปที่อื่นก็ได้ บางครั้งมันมุ่งไปพังด่านของย่านที่ยึดคืนแล้ว เกมเตือนก่อนถึง ไปล่อมันออกหรือซ่อมด่านทีหลังได้'],
    ['mask', 'กลุ่มโจร', 'ตั้งแต่วันที่ 2 โจรจากโรงเลื่อยเก่าจะดักขอของบนถนนนอกเมือง วันต่อมาอาจมาถึงฐาน โดยวิทยุเตือนก่อนหนึ่งชั่วโมง เลือกจ่าย ต่อรอง หรือขู่กลับก็ได้ ถือปืนและมีเพื่อนอยู่ข้าง ๆ แล้วเขาจะเกรงใจกว่า ของที่โดนปล้นตามไปเอาคืนจากค่ายได้ และแลกของกันได้ที่ประตูค่าย'],
    ['boat', 'หน้าน้ำหลากและเรือ', 'ราววันที่ 6–7 แม่น้ำจะเอ่อท่วมบ้านริมน้ำ เกมเตือนล่วงหน้าข้างนาฬิกา ย้ายอาหารกับยาขึ้นที่สูงหรือสร้างชั้นยกของ วางกระสอบทรายในฐานให้น้ำลด เดินลุยน้ำจะช้าและรถดับ แต่พายเรือที่ผูกไว้ตามท่าเข้าไปตามถนนที่จมได้'],
    ['shield', 'ป้อมฐานและคืนบุกใหญ่', 'ปักธงฐานในบ้านที่เลือก ตอกไม้กั้นแล้วเสริมแผ่นเหล็กทับที่ประตูกับหน้าต่าง คืนวันที่ 4 ราวสองทุ่มครึ่งฝูงใหญ่จะบุกมา 3 รอบ รักษาธงไว้ให้ได้ถึงจบคืนแล้วจะมีลังรางวัล จากนั้นมาอีกทุก 4–5 วัน (เมืองแบบเอาชีวิตรอดและตามเนื้อเรื่อง) อยากลองกำแพงเมื่อไรก็เปิดหน้า ทีม แล้วกด “เรียกฝูงมาลองกำแพง”'],
    ['tower', 'หอคอยและสปอตไลต์', 'หอคอยขึ้นได้ 2 คน ยิงข้ามรั้วได้ไกลขึ้น สปอตไลต์ต้องอยู่ใกล้เครื่องปั่นไฟ ซอมบี้ที่โดนส่องเดินช้าลงและกระสือไม่กล้าเข้า'],
  ]],
  ['letter', 'เมืองแบบตามเนื้อเรื่อง', [
    ['quest', 'จดหมายและภารกิจ', 'มีเฉพาะเมืองที่เปิดเนื้อเรื่อง ในบ้านและร้านค้ามีจดหมายที่คนทิ้งไว้ เห็นเป็นประกายจาง ๆ บนพื้น อ่านแล้วรู้ว่าเกิดอะไรขึ้นที่นี่ และรู้ที่ซ่อนของ แตะบรรทัดเป้าหมายใต้นาฬิกาเพื่อเปิดแท็บภารกิจ'],
    ['folk', 'ผู้รอดชีวิต', 'บางวันมีคนเรียกขอความช่วยเหลือทางวิทยุ ไปหาตามจุดในแผนที่ แตะ “พาออกไปด้วยกัน” แล้วเดินนำกลับมาที่ธงฐาน เขาจะอยู่ช่วยงาน เช่น ทำกับข้าว ซ่อมประตู ทำแผล หรือเฝ้ายาม ใส่ของกินในลังของฐานไว้ให้เขาด้วย'],
    ['heli', 'หนีออกจากเมือง', 'มีเฉพาะเมืองที่เปิดเนื้อเรื่อง หาเครื่องส่งวิทยุ รวบรวมชิ้นส่วน 4 ชิ้น เรียกเฮลิคอปเตอร์ แล้วรอดไปให้ถึงจุดรับ'],
  ]],
];
const KEYS = 'คอมพิวเตอร์: WASD เดิน · Shift วิ่ง · C ย่อ · เมาส์เล็ง คลิกซ้ายตี ค้างจนวงเต็มแล้วปล่อยคือตีหนัก คลิกขวาค้างเล็ง · X หลบ · Space ผลัก กดรัว ๆ เพื่อดิ้นตอนโดนจับ · E โต้ตอบ · R บรรจุกระสุน · F ไฟฉาย · Tab กระเป๋า · B สร้าง · H ร่างกาย · L เป้าหมายและภารกิจ · M แผนที่ · T แชท · Q สลับอาวุธ · N ไมค์ · J พูดวิทยุ · O ส่องกล้อง · U กล้องมองกลางคืน · P ถ่ายรูป';

export class Menu {
  root: HTMLElement; page: Page = ''; me: Profile; opts: Options = presetOpt(PRESETS[0]); private town = 0; info?: RoomMsg; private inner: HTMLElement; private note = ''; private dead?: Extract<S2C, { k: 'dead' }>; private wait = false; private how: Page = 'title';
  constructor(private app: App, host: HTMLElement) {
    this.root = el('div', 'menu'); this.inner = el('div', 'in'); this.root.append(this.inner); host.append(this.root); const r = Math.floor(Math.random() * NAMES.length), rnd = (n: number): number => Math.floor(Math.random() * n); this.me = store.get<Profile>('me', { name: NAMES[r], prof: rnd(PROFS.length), look: { skin: rnd(SKINS.length), hair: rnd(3), style: rnd(8) } });
    taps(this.root); this.root.addEventListener('click', e => this.click(e.target as HTMLElement)); this.root.addEventListener('input', e => { const i = e.target as HTMLInputElement; if (i.name === 'nick') { this.me.name = i.value.slice(0, 16); this.keep(); } else if (i.name === 'code') { const c = code(i.value); if (c !== i.value) i.value = c; } else this.app.setInput(i); }); this.root.addEventListener('submit', e => { e.preventDefault(); const c = code($<HTMLInputElement>('input[name=code]', this.root)?.value ?? ''); if (c) void this.app.enter(c); else this.say('ใส่รหัสห้องก่อน เช่น DONG7'); });
  }
  private keep(): void { store.set('me', this.me); }
  say(m: string): void { this.note = m; const n = this.root.querySelector('.note'); if (n) { n.textContent = m; cls(n, 'on', !!m); } }
  go(p: Page, note = ''): void { this.page = p; this.note = note; this.wait = false; cls(this.root, 'on', !!p); this.root.dataset.p = p; document.documentElement.dataset.page = p || 'play'; this.render(true); this.app.shift(); }
  private render(force = false): void {
    const p = this.page; if (force) this.inner.className = 'in ' + p; const h = p === 'title' ? this.title() : p === 'room' ? this.rooms() : p === 'how' ? this.howto() : p === 'set' ? `${this.head('ตั้งค่า')}${this.app.panels.settings(true)}` : p === 'lobby' ? this.lobby() : p === 'load' ? this.loading() : p === 'dead' ? this.died() : p === 'end' ? this.inner.innerHTML : '';
    const sc = this.inner.querySelector('.scroll')?.scrollTop ?? 0, f = document.activeElement as HTMLInputElement | null, nm = f?.name, a = f?.selectionStart; put(this.inner, h); const s = this.inner.querySelector('.scroll'); if (s) s.scrollTop = sc; if (nm) { const i = this.inner.querySelector<HTMLInputElement>(`input[name=${nm}]`); if (i && i !== document.activeElement) { i.focus(); if (a !== null && a !== undefined) i.setSelectionRange(a, a); } }
  }
  private head(t: string, to = 'title'): string { return `<header class="mh"><button data-g="${to}" aria-label="กลับ">${ui('back')}</button><h2>${t}</h2></header>`; }

  // ───────── หน้าแรก: ป้ายบอกทาง ─────────
  private title(): string {
    const last = store.get<string[]>('rooms', [])[0], solo = !!store.get('solo', null), arrow = (d: number): string => `<svg viewBox="0 0 24 24" class="arw" style="transform:rotate(${d}deg)" aria-hidden="true"><path d="M12 2 4.500 10.500h4.700V22h5.600V10.500h4.700z" fill="currentColor"/></svg>`, row = (g: string, d: number, t: string, s: string): string => `<button data-g="${g}">${arrow(d)}<b>${t}</b><small>${s}</small></button>`;
    return `<div class="board"><div class="posts"><i></i><i></i></div><div class="sign"><div class="name"><span class="shield"><i>ทล.</i>7</span><div><h1>อำเภอร้าง</h1><p>DEAD DISTRICT</p></div></div>${this.app.demo ? '' : row('room', 0, 'เล่นกับเพื่อน', 'รวมเรา 7 คน')}${last && !this.app.demo ? row('last', 0, `กลับห้อง ${esc(last)}`, 'ห้องล่าสุด') : ''}${row('solo', this.app.demo ? 0 : 45, solo ? 'เล่นคนเดียวต่อ' : 'เล่นคนเดียว', solo ? 'มีเมืองเดิมอยู่' : 'ไม่ต้องใช้เน็ต')}${solo ? row('new', 90, 'เริ่มเมืองใหม่', 'เล่นคนเดียว') : ''}<div class="two"><button data-g="how">${ui('eye')}วิธีเล่น</button><button data-g="set">${ui('gear')}ตั้งค่า</button></div></div></div><p class="note ${this.note ? 'on' : ''}">${esc(this.note)}</p>`;
  }
  private rooms(): string { const L = store.get<string[]>('rooms', []); return `${this.head('เล่นกับเพื่อน')}<div class="rm"><section><h3>เปิดห้องใหม่</h3><p>ได้รหัสห้องและลิงก์ส่งให้เพื่อนอีก 6 คน ใครเข้าก่อนเล่นก่อนได้เลย</p><button class="wide pri" data-new>${ui('plus')} เปิดห้อง</button></section><section><h3>มีรหัสแล้ว</h3><form><input name="code" placeholder="รหัสห้อง" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="8" enterkeyhint="go"><button class="pri">เข้าห้อง</button></form>${L.length ? `<div class="rec">${L.slice(0, 5).map(c => `<button data-room="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}</section></div><p class="note ${this.note ? 'on' : ''}">${esc(this.note)}</p>`; }
  private howto(): string { return `${this.head('วิธีเล่น', 'back')}<div class="how scroll">${HOW.map(([i, n, L], k) => `<details${k ? '' : ' open'}><summary>${ui(i)}<b>${n}</b></summary><div>${L.map(([c, t, d]) => `<section>${ui(c)}<div><h3>${t}</h3><p>${d}</p></div></section>`).join('')}</div></details>`).join('')}<p class="tip">${KEYS}</p></div>`; }
  private loading(): string { return `<div class="load"><h2>${esc(this.note || 'กำลังเตรียมเมือง')}</h2><div class="pbar"><i></i></div><button data-g="title">ยกเลิก</button></div>`; }
  progress(k: number, t = ''): void { const i = this.root.querySelector<HTMLElement>('.pbar i'); if (i) i.style.transform = `scaleX(${k.toFixed(3)})`; if (t) { const h = this.root.querySelector('.load h2'); if (h) h.textContent = t; } }

  // ───────── เลือกตัวละคร ─────────
  room(m: RoomMsg): void { this.info = m; if (this.page === 'lobby') this.render(); }
  private lobby(): string {
    const r = this.info, a = this.app; if (!r) return this.loading(); const P = PROFS[this.me.prof], L = this.me.look, mine = a.token(), me = mine ? r.ps.find(p => p.id === mine.id && p.name === mine.name) : undefined, off = r.ps.filter(p => !p.on && p !== me), full = r.ps.length >= r.max && !me;
    const team = r.ps.length ? `<ul class="who">${r.ps.map(p => `<li class="${p.on ? 'on' : ''}"><b>${esc(p.name)}</b><span>${PROFS[p.prof].n}${p.dead ? ' · เสียชีวิต' : ''}</span>${p.on ? '<em>กำลังเล่น</em>' : p === me ? '<em>ตัวคุณ</em>' : `<button data-take="${p.id}">เล่นตัวนี้</button>`}</li>`).join('')}</ul>` : ''; void off;
    const head = `<header class="mh"><button data-g="title" aria-label="กลับ">${ui('back')}</button><h2>${a.local ? 'เล่นคนเดียว' : `ห้อง ${esc(r.code)}`}</h2><span>วันที่ ${r.day}${r.fresh ? '' : ` · ${townName(r.opt)}`}</span>${a.local ? '' : `<button class="inv" data-inv>${ui('share')}ชวนเพื่อน</button>`}</header>`;
    if (me) return `${head}<div class="lob scroll"><section class="cont"><h3>ยินดีต้อนรับกลับ ${esc(me.name)}</h3><p>${PROFS[me.prof].n} · จัดการซอมบี้ไปแล้ว ${me.kills}${me.dead ? ' · เสียชีวิต เริ่มตัวใหม่ได้เมื่อเข้าเกม' : ''}</p></section>${team}</div><footer class="goin"><button class="pri" data-join ${this.wait ? 'disabled' : ''}>${this.wait ? 'กำลังเข้าเมือง…' : 'เล่นต่อ'}</button></footer>`;
    return `${head}<div class="lob scroll">${team}${r.fresh ? townPick(this.opts, this.town) : ''}${full ? '<p class="warn">ห้องเต็ม 7 คนแล้ว เลือกเล่นตัวละครที่ออฟไลน์อยู่ได้</p>' : `<label class="nick"><span>ชื่อ</span><input name="nick" maxlength="16" value="${esc(this.me.name)}" autocomplete="off" spellcheck="false" enterkeyhint="done"></label>
<div class="profs">${PROFS.map((p, i) => `<button data-pf="${i}" class="${i === this.me.prof ? 'act' : ''}${r.ps.some(q => q.prof === i) ? ' used' : ''}"><i style="background:${hex(p.shirt)};border-color:${hex(p.acc)}"></i><b>${p.n}</b></button>`).join('')}</div>
<section class="pd"><p>${esc(P.d)}</p><div class="kit">${P.items.map(([id, n]) => `<span title="${esc(def(T(id)).n)}">${item(T(id))}${n > 1 ? `<em>×${n}</em>` : ''}</span>`).join('')}</div><div class="sk">${Object.entries(P.skills).map(([k, v]) => `<span>${SKILLS[k as Skill]} ${v}</span>`).join('')}</div></section>
<div class="lk"><div class="sty">${STYLES.map((n, i) => `<button data-lk="style" data-v="${i}" class="${L.style === i ? 'act' : ''}">${n}</button>`).join('')}</div><div class="sw2"><span>ผิว</span>${SKINS.map((c, i) => `<button data-lk="skin" data-v="${i}" class="${L.skin === i ? 'act' : ''}" style="background:${hex(c)}" aria-label="สีผิว ${i + 1}"></button>`).join('')}<span>ผม</span>${HAIRS.map((c, i) => `<button data-lk="hair" data-v="${i}" class="${L.hair === i ? 'act' : ''}" style="background:${hex(c)}" aria-label="สีผม ${i + 1}"></button>`).join('')}</div></div>
`}</div>
<footer class="goin"><p class="note ${this.note ? 'on' : ''}">${esc(this.note)}</p>${full ? '' : `<button class="pri" data-join ${this.wait ? 'disabled' : ''}>${this.wait ? 'กำลังเข้าเมือง…' : 'เข้าเมือง'}</button>`}</footer>`;
  }
  join(take = 0): void { this.me.name = this.me.name.trim() || NAMES[Math.floor(Math.random() * NAMES.length)]; this.keep(); this.wait = true; this.render(); this.app.join(take); }
  fail(m: string): void { this.wait = false; this.note = m; if (this.page === 'lobby') this.render(); else this.go('title', m); }

  // ───────── ตาย / จบเกม ─────────
  die(m: Extract<S2C, { k: 'dead' }>): void { this.dead = m; this.go('dead'); }
  private died(): string { const d = this.dead, P = PROFS[this.me.prof]; return `<div class="dd"><h1>คุณเสียชีวิต</h1><p class="why">${esc(d?.why ?? '')}</p><p>รอดมาได้ถึงวันที่ ${d?.day ?? 1} · จัดการซอมบี้ ${d?.kills ?? 0}</p><p class="tip">ของในตัวยังอยู่ที่ศพ กลับไปเก็บได้ แต่ถ้าโดนกัดมา ศพอาจลุกขึ้นมาเดินเสียก่อน</p><div class="profs">${PROFS.map((p, i) => `<button data-pf="${i}" class="${i === this.me.prof ? 'act' : ''}"><i style="background:${hex(p.shirt)};border-color:${hex(p.acc)}"></i><b>${p.n}</b></button>`).join('')}</div><p class="pdx">${esc(P.d)}</p>${this.where()}<div class="row2"><button data-watch>${ui('eye')} ดูเพื่อนเล่น</button><button class="pri" data-re>เกิดใหม่เป็นคนใหม่</button></div></div>`; }
  /** ที่เกิดใหม่: กับทีม หรือจุดพักในย่านที่ยึดคืนแล้ว */ private haven = 0;
  private where(): string { const L = havens(this.app.sim); if (!L.length) return ''; if (!L.some(q => q[0] === this.haven)) this.haven = 0; return `<div class="hv"><span>เริ่มที่</span>${[[0, 'กับทีม'] as [number, string], ...L].map(([i, n]) => `<button data-hv="${i}" class="${i === this.haven ? 'act' : ''}">${esc(n)}</button>`).join('')}</div>`; }
  end(m: Extract<S2C, { k: 'end' }>): void {
    const ok = m.ps.some(p => p.saved), P = m.ppl.map(i => WHO[i]).filter(w => !!w), say: string[] = ok ? [m.ev >= PROOF ? LAST.truth : LAST.dark, ...(m.pg >= PAGES ? [LAST.serum] : [])] : [];
    this.go('end'); put(this.inner, `<div class="dd win"><div class="scroll"><h1>${ok ? 'หนีออกมาได้แล้ว' : 'ไม่มีใครรอด'}</h1><p>อยู่ในอำเภอร้าง ${m.day} วัน (${Math.floor(m.hours)} ชั่วโมงในเกม)</p>${say.map(t => `<p class="ep">${t}</p>`).join('')}<ul class="res">${m.ps.map(p => `<li class="${p.saved ? 'ok' : ''}"><b>${esc(p.name)}</b><span>${PROFS[p.prof].n}</span><em>ซอมบี้ ${p.kills}</em><strong>${p.saved ? 'รอดชีวิต' : 'ไม่รอด'}</strong>${this.app.book.tagOf(p.name)}</li>`).join('')}</ul>${ok && P.length ? `<h3>คนที่รอดมาด้วยกัน ${P.length} คน</h3><ul class="res fam">${P.map(w => `<li><b>${w.n}</b><span>${w.last}</span></li>`).join('')}</ul>` : ''}</div><footer><p class="pdx">อยู่ต่อแล้วฐาน ของ และทุกคนยังอยู่ครบ เรียก ฮ. ได้อีกครั้งในวันถัดไป</p><div class="fin"><button class="pri" data-stay>${ui('flag')} อยู่ต่อในเมืองนี้</button><button data-g="title">หน้าแรก</button><button data-again>เริ่มเมืองใหม่ด้วยกัน</button></div></footer></div>`);
  }

  private click(g: HTMLElement): void {
    const a = this.app, at = (k: string): string | undefined => g.closest<HTMLElement>(`[data-${k}]`)?.getAttribute('data-' + k) ?? undefined; let v: string | undefined; if (g.closest('button')) { a.snd.unlock(); a.snd.play('tap', .4); }
    if ((v = at('g'))) { if (v === 'last') void a.enter(store.get<string[]>('rooms', [])[0]); else if (v === 'solo') void a.solo(); else if (v === 'new') { const b = g.closest('button')!; if (b.dataset.sure) void a.solo(true); else { b.dataset.sure = '1'; b.querySelector('small')!.textContent = 'แตะอีกครั้งเพื่อลบเมืองเดิม'; } } else if (v === 'back') { const h = this.how; this.how = 'title'; if (a.state === 'play') this.go(''); else this.go(h); } else if (v === 'title') a.home(); else this.go(v as Page); return; }
    if (at('new') !== undefined) { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let c = ''; for (let i = 0; i < 5; i++) c += A[Math.floor(Math.random() * A.length)]; void a.enter(c); return; } if ((v = at('room'))) { void a.enter(v); return; } if (at('join') !== undefined) { this.join(); return; } if ((v = at('take'))) { this.join(+v); return; } if (at('inv') !== undefined) { void a.invite(); return; }
    if ((v = at('pf'))) { this.me.prof = +v; this.keep(); this.render(); return; } if ((v = at('lk'))) { this.me.look = { ...this.me.look, [v]: Number(at('v')) }; this.keep(); this.render(); return; } if ((v = at('rall'))) { this.town = +v; this.render(); if (!this.town) this.root.querySelector('.lob')?.scrollTo(0, 0); return; } const O = pickRule(g, this.opts); if (O) { this.opts = O; this.render(); return; }
    if (at('re') !== undefined) { a.sim.cmd({ k: 'respawn', name: this.me.name, prof: this.me.prof, look: this.me.look, ...(this.haven ? { at: this.haven } : {}) }); return; } if ((v = at('hv'))) { this.haven = +v; this.render(); return; } if (at('watch') !== undefined) { this.go(''); a.watch = true; return; } if (at('stay') !== undefined) { a.sim.cmd({ k: 'stay' }); return; } if (at('again') !== undefined) { const b = g.closest('button')!; if (b.dataset.sure) a.sim.cmd({ k: 'again' }); else { b.dataset.sure = '1'; b.textContent = 'แตะอีกครั้ง เมืองเดิมจะหายไป'; } return; } if (a.setClick(g)) this.render();
  }
  help(): void { this.how = ''; this.go('how'); }
}
