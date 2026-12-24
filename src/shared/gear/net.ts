/** ข้อความของไอเทมใช้งาน ใช้ k: 'gear' ทั้งสองทาง แยกเรื่องด้วย o (ตั้งชื่อ o ไม่ให้ซ้ำกันข้ามกลุ่ม) */
export interface GearMsg { k: 'gear'; o: string; /** ผู้เล่น รถ หรือวัตถุที่เกี่ยวข้อง */ id?: number; p?: number; x?: number; z?: number; a?: number; h?: number; t?: number; n?: number; on?: boolean; l?: number[]; s?: string }
