import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export function assertCleanAudit(report) {
  assert.equal(report?.auditReportVersion, 2, 'Missing or unsupported npm audit report')
  assert.ok(!report.error, 'npm audit reported an execution error')
  assert.ok(report.vulnerabilities && typeof report.vulnerabilities === 'object' &&
    !Array.isArray(report.vulnerabilities), 'Missing vulnerability results')
  const findings = Object.keys(report.vulnerabilities)
  assert.equal(report.metadata?.vulnerabilities?.total, findings.length, 'Incomplete npm audit report')
  assert.equal(findings.length, 0, `Blocking dependency findings: ${findings.join(', ')}`)
}

function runAudit() {
  assert.ok(process.env.npm_execpath, 'Run this gate using npm run audit:ci')
  const audit = spawnSync(process.execPath, [process.env.npm_execpath,
    'audit', '--offline=false', '--json', '--audit-level=low'], {
    encoding: 'utf8', timeout: 120_000, maxBuffer: 10 * 1024 * 1024,
  })
  if (audit.error) throw audit.error
  console.log(audit.stdout)
  if (audit.stderr) console.error(audit.stderr)
  assertCleanAudit(JSON.parse(audit.stdout))
  assert.equal(audit.status, 0, 'npm audit failed to complete successfully')
  console.log('Full dependency audit passed.')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    runAudit()
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
