const fs=require('fs'),path='docs/assets/ASSET_REQUESTS.json',s=fs.readFileSync(path,'utf8'),r=JSON.parse(s).requests
const d=[
'Sân gạch nâu đỏ phẳng y=0, trống trong ±7.15. Khung đá, ngọc đỏ viền vàng, bốn đèn lồng phát sáng material fire.',
'Ô đá kem vát cạnh, khắc mai năm cánh.',
'Ô bảo vệ viền vàng, ngọc bích, mai vàng tâm son.',
'Ô ra quân có sao vàng năm cánh.',
'Ô cửa chuồng có mũi tên vàng hướng +X.',
'Bậc về đích viền vàng, họa tiết hình thoi.',
'Bệ tròn hoa mai, mặt cao 0.12, bốn vị trí (±0.77, ±0.77).',
'Bệ gieo xúc xắc tròn sơn son thếp vàng, hoa mai và ngọc bích.',
'Ảnh đục. Đình làng, tam quan, pháo hoa, hồ phản chiếu. Chân trời 35–40%, nửa dưới sân lát thoáng.',
'Ảnh alpha, đèn lồng, mái đình, mai đào hai mép, mỗi bên ≤20%, giữa trong suốt.',
'Ảnh alpha, bánh chưng, hoa và đá ở hai góc dưới, giữa trong suốt.',
'Bốn dải hoa mai, đào, lá thẻ MASK và đá quanh tường. Trống trong ±7.15.',
'Trụ đèn lồng đổi màu dự phòng, chỉ dùng nếu bàn thiếu đèn góc.',
'Cổng chuồng sơn son thếp vàng, giữ node, material và 4 clip theo assets/source/A29/README.md.',
'Xúc xắc men ngà điểm son và ngọc. +Y=1, -Y=6, +X=3, -X=4, +Z=2, -Z=5.'
]
const arr=r.filter(t=>t.id.includes('pho_viet')).map((t,i)=>({...t,id:t.id.replace('pho_viet','xuan_phu_quy'),description:'Xuân Phú Quý. '+d[i],visualReference:'assets/source/xuan_phu_quy/reference.png',resolution:i===11?'±9.75, cao ≤ 0.7, atlas alpha 512²':t.resolution,acceptanceCriteria:[d[i],i===11?'Giới hạn ±9.75, cao ≤0.7.':t.resolution,'Tết Việt, sơn son thếp vàng. Không chữ, logo, UI. Đúng ngân sách và quy ước ASSET_CONTRACT.'],status:'REQUESTED'}))
if(arr.length!==15||r.some(t=>t.id.includes('xuan_phu_quy')))throw Error('check requests')
const e=s.includes('\r')?'\r\n':'\n'
fs.writeFileSync(path,s.replace(/\s*\]\s*}\s*$/,()=>','+e+JSON.stringify(arr,null,2).slice(2,-2).split('\n').map(l=>'  '+l).join(e)+e+'  ]'+e+'}'+e).replace(/"updatedAt": ".*?"/,'"updatedAt": "2026-12-27"'))
