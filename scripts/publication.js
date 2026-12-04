const fs = require('node:fs');
const path = require('node:path');

const cohorts = ['uk', 'scotland', 'us-federal', 'us-state', 'net-targets'];

function options(args, source) {
  const values = new Map();
  for (let i = 0; i < args.length; i += 2) {
    if (!['--output', '--cohorts'].includes(args[i]) || values.has(args[i]) || !args[i + 1] || args[i + 1].startsWith('--')) {
      throw new Error('Usage: node scripts/build.js [--output NEW_DIRECTORY] [--cohorts all|original[,uk,scotland,us-federal,us-state,net-targets]]');
    }
    values.set(args[i], args[i + 1]);
  }
  const selection = values.get('--cohorts') || 'all';
  const active = new Set(selection === 'all' ? cohorts : selection.split(',').filter(name => name !== 'original'));
  for (const cohort of active) if (!cohorts.includes(cohort)) throw new Error('Unknown publication cohort: ' + cohort);
  const output = values.has('--output') ? path.resolve(values.get('--output')) : source;
  if (values.has('--output') && fs.existsSync(output)) throw new Error('Output must be a new directory: ' + output);
  if (selection !== 'all' && output === source) throw new Error('Staged builds require an isolated --output directory.');
  return { output, active, isolated: output !== source };
}

function cohortFor(family) {
  if (family.mode === 'net') return 'net-targets';
  if (family.region === 'scotland') return 'scotland';
  if (family.state) return 'us-state';
  return family.country === 'uk' ? 'uk' : 'us-federal';
}

function categoryFor(family) {
  return family.mode === 'net' ? family.country + '-net-targets' : family.state ? 'us-state'
    : family.region === 'scotland' ? 'scotland' : family.country + '-' + family.period;
}

module.exports = { options, cohortFor, categoryFor };
