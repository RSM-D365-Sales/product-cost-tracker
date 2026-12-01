// Reconciliation summary for the SUNSET edition: per-item landed cost vs item
// cost, the anchor rows, expected POs, vendor mix and the production-plan
// story. Loads modules through Vite so the VITE_EDITION override plugin applies.
//
//   cd web; $env:VITE_EDITION='sunset'; node scripts/sunset-recon.mjs; Remove-Item Env:VITE_EDITION
import { createServer } from 'vite'
import { resolve } from 'node:path'

const root = process.argv[2] ?? process.cwd()
process.chdir(root)
const server = await createServer({
  root,
  configFile: resolve(root, 'vite.config.ts'),
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  logLevel: 'error',
})
globalThis.performance ??= { now: () => Date.now() }
try {
  const { mockProvider } = await server.ssrLoadModule('/src/providers/mockProvider.ts')
  const seed = await server.ssrLoadModule(process.env.VITE_EDITION ? '/src/editions/' + process.env.VITE_EDITION + '/data/seed.ts' : '/src/data/seed.ts')
  const f = (n, d = 2) => Number(n).toFixed(d)
  const rows = seed.seedRows()
  console.log('edition', process.env.VITE_EDITION, 'company', process.env.VITE_COMPANY, '| items', seed.ITEMS.length, '| rows', rows.length)

  for (const it of seed.ITEMS) {
    const r = rows.filter((x) => x.itemNumber === it.itemNumber)
    const qty = r.reduce((s, x) => s + x.quantityReceived, 0)
    const wavg = r.reduce((s, x) => s + x.quantityReceived * x.landedCost, 0) / (qty || 1)
    const gap = ((it.currentCost / wavg - 1) * 100)
    console.log(
      it.itemNumber.padEnd(17), it.kind.padEnd(9), String(r.length).padStart(3), 'rows',
      ' wavgLanded', f(wavg, 3).padStart(8), ' currentCost', f(it.currentCost, 3).padStart(8),
      ' gap', f(gap, 1).padStart(6) + '%', ' margin@wavg', f((1 - wavg / it.sellingPrice) * 100, 1) + '%',
    )
  }

  console.log('\n-- anchors (focus) --')
  for (const r of rows.filter((x) => ['PO-000241','PO-000258','PO-000273','PO-000249','PO-000269','P000318','P000341','P000369','P000327','P000358'].includes(x.purchaseOrderNumber))
    .sort((a, b) => a.purchaseOrderNumber.localeCompare(b.purchaseOrderNumber))) {
    console.log(r.purchaseOrderNumber.padEnd(10), r.receiptNumber.padEnd(10), r.itemNumber.padEnd(16), r.receiptDate, r.batchNumber.padEnd(24), r.siteId, r.warehouseId.padEnd(7), String(r.quantityReceived).padStart(6), 'fob', f(r.purchasePriceFob), 'chg', f(r.landedCost - r.purchasePriceFob), 'landed', f(r.landedCost), r.sourceBatchNumber ? '<- ' + r.sourceBatchNumber : '')
  }

  for (const item of ['RAW-PEP-BELL', 'RAW-TOM-ROMA']) {
    const res = await mockProvider.getProductCostInquiry({ itemNumber: item })
    console.log(`\n-- ${item} expected POs --`)
    for (const e of res.expected ?? []) console.log(e.purchaseOrderNumber, e.receiptDate, e.vendorAccount, e.vendorName, e.quantityReceived, 'landed', f(e.landedCost))
    console.log('vendors:', (res.vendors ?? []).map((v) => `${v.vendorAccount} ${v.vendorName} (${v.leadTimeDays}d)`).join('; '))
    const byV = {}
    for (const r of res.rows) { byV[r.vendorName] ??= { n: 0, q: 0, v: 0 }; byV[r.vendorName].n++; byV[r.vendorName].q += r.quantityReceived; byV[r.vendorName].v += r.quantityReceived * r.purchasePriceFob }
    for (const [k, v] of Object.entries(byV)) console.log('  ', k.padEnd(30), v.n, 'rows, avg fob', f(v.v / v.q, 3))
    const imp = res.impact
    console.log('impact supplies', imp?.supplies.length, 'demands', imp?.demands.length)
  }

  for (const [item, lineIds] of [['SG-PEP-BELL-3CT', undefined], ['SG-PEP-BELL-3CT', ['CWT-P1', 'CWT-P2', 'CWT-CP1']], ['SG-TOM-ROM-3LB', undefined]]) {
    const p = await mockProvider.getProductionCostInquiry({ itemNumber: item, lineIds })
    console.log(`\n-- production ${item} lines=${lineIds ?? 'default'} --`)
    console.log('rollup total', f(p.rollup.total), 'currentCost', f(p.rollup.currentCost))
    console.log('on hand:', p.onHand.filter((b) => b.itemNumber.startsWith('RAW')).map((b) => `${b.batchNumber} ${b.quantity} exp ${b.daysToExpiry}d ${b.status}`).join(' | '))
    const s = p.summary
    console.log('runs', s.runCount, 'qty', s.plannedQuantity, 'avg', f(s.averageCostPerUnit), 'atRisk qty', s.atRiskQuantity, 'value', f(s.atRiskValue), 'util', f(s.capacityUtilisation * 100, 0) + '%')
    console.log('binding:', s.bindingConstraint)
    for (const w of p.warnings) console.log('  warn:', w)
  }
  for (const it of seed.ITEMS.filter((i) => i.kind === 'finished')) {
    const p = await mockProvider.getProductionCostInquiry({ itemNumber: it.itemNumber })
    console.log(it.itemNumber.padEnd(17), 'rollup', f(p.rollup.total).padStart(7), 'cost', f(it.currentCost).padStart(6), 'runs', String(p.summary.runCount).padStart(3), 'atRisk', f(p.summary.atRiskValue).padStart(9), '|', p.summary.bindingConstraint.slice(0, 70))
  }
} finally {
  await server.close()
}
