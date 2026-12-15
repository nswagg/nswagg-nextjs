import assert from 'node:assert/strict'
import { test } from 'node:test'
import { assertCleanAudit } from './audit-ci.mjs'

const cleanReport = {
  auditReportVersion: 2,
  vulnerabilities: {},
  metadata: { vulnerabilities: { total: 0 } },
}

test('accepts a complete, clean audit', () => {
  assert.doesNotThrow(() => assertCleanAudit(cleanReport))
})

test('blocks findings at every severity, including the former exception', () => {
  for (const [name, severity] of [['example', 'low'], ['braces', 'high']]) {
    const report = {
      ...cleanReport,
      vulnerabilities: { [name]: { severity } },
      metadata: { vulnerabilities: { total: 1 } },
    }
    assert.throws(() => assertCleanAudit(report), new RegExp(`Blocking dependency findings: ${name}`))
  }
})

test('rejects audit service errors, incomplete reports, and unsupported formats', () => {
  const invalidReports = [
    undefined,
    {},
    { ...cleanReport, auditReportVersion: 1 },
    { ...cleanReport, error: { code: 'ENOTFOUND' } },
    { ...cleanReport, vulnerabilities: [] },
    { ...cleanReport, metadata: {} },
    { ...cleanReport, metadata: { vulnerabilities: { total: 1 } } },
  ]
  for (const report of invalidReports) {
    assert.throws(() => assertCleanAudit(report))
  }
})
