// Adds the standard Europe + Canada ports to the portal's port list and tags known ports with
// their country / UN-LOCODE. Never deletes or renames anything.
//
//   node seed-ports.js            -> dry run: prints what it would add / tag
//   node seed-ports.js --apply    -> writes it
//   node seed-ports.js --apply --company cmp-sweetfresh-0001
//
// Existing ports are matched by city name (case-insensitive), so "Port of Rotterdam", "Rotterdam" and
// "ROTTERDAM, NL" are all treated as the same port and are not added twice.
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const COMPANY = args.includes('--company') ? args[args.indexOf('--company') + 1] : 'cmp-sweetfresh-0001';

// create:true  -> added when missing.   create:false -> only tagged if it already exists.
const PORTS = [
  // ── Europe (new) ──
  ['Port of Rotterdam', 'Netherlands', 'NLRTM', 'rotterdam', true],
  ['Port of Antwerp', 'Belgium', 'BEANR', 'antwerp', true],
  ['Port of Hamburg', 'Germany', 'DEHAM', 'hamburg', true],
  ['Port of Bremerhaven', 'Germany', 'DEBRV', 'bremerhaven', true],
  ['Port of Le Havre', 'France', 'FRLEH', 'le havre', true],
  ['Port of Marseille-Fos', 'France', 'FRMRS', 'marseille', true],
  ['Port of Valencia', 'Spain', 'ESVLC', 'valencia', true],
  ['Port of Barcelona', 'Spain', 'ESBCN', 'barcelona', true],
  ['Port of Algeciras', 'Spain', 'ESALG', 'algeciras', true],
  ['Port of Genoa', 'Italy', 'ITGOA', 'genoa', true],
  ['Port of Sines', 'Portugal', 'PTSIN', 'sines', true],
  ['Port of Piraeus', 'Greece', 'GRPIR', 'piraeus', true],
  ['Port of Felixstowe', 'England', 'GBFXT', 'felixstowe', true],
  ['Port of Southampton', 'England', 'GBSOU', 'southampton', true],
  ['Port of London Gateway', 'England', 'GBLGP', 'london', true],
  ['Port of Gothenburg', 'Sweden', 'SEGOT', 'gothenburg', true],
  ['Port of Aarhus', 'Denmark', 'DKAAR', 'aarhus', true],
  ['Port of Oslo', 'Norway', 'NOOSL', 'oslo', true],
  // ── Canada (new) ──
  ['Port of Vancouver', 'Canada', 'CAVAN', 'vancouver', true],
  ['Port of Prince Rupert', 'Canada', 'CAPRR', 'prince rupert', true],
  ['Port of Montreal', 'Canada', 'CAMTR', 'montreal', true],
  ['Port of Halifax', 'Canada', 'CAHAL', 'halifax', true],
  ['Port of Saint John', 'Canada', 'CASJB', 'saint john', true],
  ['Port of Toronto', 'Canada', 'CATOR', 'toronto', true],
  // ── Tag only (already used for Morocco→USA and the other origins) ──
  ['Port of Agadir', 'Morocco', 'MAAGA', 'agadir', false],
  ['Port of Casablanca', 'Morocco', 'MACAS', 'casablanca', false],
  ['Port of Tanger Med', 'Morocco', 'MAPTM', 'tanger', false],
  ['Port of Callao', 'Peru', 'PECLL', 'callao', false],
  ['Port of Paita', 'Peru', 'PEPAI', 'paita', false],
  ['Port of Valparaiso', 'Chile', 'CLVAP', 'valpara', false],
  ['Port of San Antonio', 'Chile', 'CLSAI', 'san antonio', false],
  ['Port of Durban', 'South Africa', 'ZADUR', 'durban', false],
  ['Port of Cape Town', 'South Africa', 'ZACPT', 'cape town', false],
  ['Port of Buenos Aires', 'Argentina', 'ARBUE', 'buenos aires', false],
  ['Port of Montevideo', 'Uruguay', 'UYMVD', 'montevideo', false],
  ['Port of Mersin', 'Turkey', 'TRMER', 'mersin', false],
  ['Port of Izmir', 'Turkey', 'TRIZM', 'izmir', false],
  ['Port of Alexandria', 'Egypt', 'EGALY', 'alexandria', false],
  ['Port of Sydney', 'Australia', 'AUSYD', 'sydney', false],
  ['Port of Newark', 'USA', 'USEWR', 'newark', false],
  ['Port of Philadelphia', 'USA', 'USPHL', 'philadelphia', false],
  ['Port of Wilmington', 'USA', 'USILM', 'wilmington', false],
  ['Port of Baltimore', 'USA', 'USBAL', 'baltimore', false],
  ['Port Everglades', 'USA', 'USPEF', 'everglades', false],
  ['Port of Miami', 'USA', 'USMIA', 'miami', false],
  ['Port of Los Angeles', 'USA', 'USLAX', 'los angeles', false],
  ['Port of Long Beach', 'USA', 'USLGB', 'long beach', false],
];

const existing = await prisma.portLocation.findMany({ where: { companyId: COMPANY } });
console.log(`${APPLY ? 'APPLY' : 'DRY RUN'} — company ${COMPANY}, ${existing.length} existing ports\n`);
let added = 0, tagged = 0;
for (const [name, country, unlocode, key, create] of PORTS) {
  const hit = existing.find((p) => p.name.toLowerCase().includes(key));
  if (hit) {
    if (!hit.country || !hit.unlocode) {
      console.log(`  tag   "${hit.name}" -> ${country}, ${unlocode}`);
      if (APPLY) await prisma.portLocation.update({ where: { id: hit.id }, data: { country: hit.country || country, unlocode: hit.unlocode || unlocode } });
      tagged++;
    }
  } else if (create) {
    console.log(`  ADD   "${name}" (${country}, ${unlocode})`);
    if (APPLY) await prisma.portLocation.create({ data: { name, country, unlocode, companyId: COMPANY } });
    added++;
  }
}
console.log(`\n${added} to add, ${tagged} to tag.${APPLY ? ' Done.' : ' Nothing written — re-run with --apply.'}`);
await prisma.$disconnect();
