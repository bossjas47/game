#!/bin/bash
# ปั้นสิ่งมีชีวิตทั้งหมดใหม่จากศูนย์ ลง public/models, art/creatures.blend และ art/animals.blend
#   BLENDER  ที่อยู่ของ Blender 4.5 LTS (ค่าเริ่มต้น: คำสั่ง blender)
#   ART_TMP  โฟลเดอร์ไฟล์ขั้นกลาง ใช้ที่ราว 1 GB (ค่าเริ่มต้น: art/tmp)
# ใช้เวลาราว 25 นาทีบนเครื่อง 4 คอร์
# ก่อนรัน วาง human_base_meshes_bundle.blend (ร่างพื้นฐาน CC0 ของ Blender Studio) ไว้ใน ART_TMP
set -euo pipefail
cd "$(dirname "$0")/.."
export ART_TMP="${ART_TMP:-$PWD/art/tmp}" TEX="${TEX:-1024}"
LOG="$ART_TMP/log"; mkdir -p "$LOG"
[ -f "${HUMAN_BASE:-$ART_TMP/human_base_meshes_bundle.blend}" ] || { echo "ไม่พบ human_base_meshes_bundle.blend ใน $ART_TMP"; exit 1; }

# รันสคริปต์หนึ่งตัวใน Blender: py ชื่อไฟล์ [ตัวเลือก...]
py() {
  local f=$1 t=$SECONDS; shift; local n="$f $*"; n=${n% }; local log="$LOG/${n// /-}.log"
  "${BLENDER:-blender}" -b -t "${THREADS:-2}" --factory-startup --python-exit-code 1 -P "art/$f.py" -- "$@" > "$log" 2>&1 || { echo "ไม่ผ่าน: $n (ดู $log)"; return 1; }
  echo "เสร็จ: $n ($((SECONDS - t)) วิ)"
}
# รันพร้อมกันหลายตัวแล้วรอให้ครบ
all() { local p=() j; for j in "$@"; do read -ra a <<< "$j"; py "${a[@]}" & p+=($!); done; for j in "${p[@]}"; do wait "$j"; done; }

all 'human m' 'human f'                                   # 1 ร่าง กระดูก เสื้อผ้า
all 'gear m shoes' 'gear f shoes'; all 'gear m hair' 'gear f hair'
all 'gear m hats' 'gear f hats'; all 'gear m gear' 'gear f gear'   # 2 รองเท้า ผม หมวก อุปกรณ์
all 'bake m' 'bake f'                                     # 3 ลดโพลิกอน เบคผิว ส่งเข้าเกม
all 'creatures brute' 'creatures screamer'; all 'creatures crawler' 'ghosts krasue'; all 'ghosts pret'
npx esbuild art/cast.ts --bundle --platform=node --format=esm --outfile="$ART_TMP/cast.mjs" --log-level=warning
node "$ART_TMP/cast.mjs" "$ART_TMP/cast.json"             # ชุดและท่าทางจากโค้ดเกม
all 'cast'                                                # art/creatures.blend
all 'animals'                                             # สัตว์ และ art/animals.blend
