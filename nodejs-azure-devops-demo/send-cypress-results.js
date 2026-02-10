const fs = require('fs');
const path = require('path');
const axios = require('axios');
const xml2js = require('xml2js');

const previewOnly = process.env.PREVIEW_ONLY === 'true';
const webhookUrl = process.env.TEAMS_WEBHOOK_URL;
const collectionUri = process.env.SYSTEM_COLLECTIONURI;
const project = process.env.SYSTEM_TEAMPROJECT;
const buildId = process.env.BUILD_BUILDID;

if (!previewOnly && !webhookUrl) {
  console.error('TEAMS_WEBHOOK_URL is missing');
  process.exit(1);
}

const resultsDir = 'test-results/cypress';

let total = 0;
let failures = 0;
let failedTests = [];

const files = fs.readdirSync(resultsDir).filter(f => f.endsWith('.xml'));

if (files.length === 0) {
  console.log('⚠️ No Cypress JUnit XML files found');
}

files.forEach(file => {
  const xml = fs.readFileSync(path.join(resultsDir, file), 'utf8');

  xml2js.parseString(xml, (err, result) => {
    if (err || !result) return;

    // Cypress usually wraps suites inside testsuites
    const suites = result.testsuites
      ? result.testsuites.testsuite
      : result.testsuite
        ? [result.testsuite]
        : [];

    suites.forEach(suite => {
      total += parseInt(suite.$?.tests || 0);
      failures += parseInt(suite.$?.failures || 0);

      if (suite.testcase) {
        suite.testcase.forEach(tc => {
          if (tc.failure) {
            failedTests.push(`• ${tc.$.name}`);
          }
        });
      }
    });
  });
});

const passed = total - failures;
const status = failures > 0 ? '❌ FAILED' : '✅ PASSED';

const testResultsUrl =
  `${collectionUri}${project}/_build/results?buildId=${buildId}&view=ms.vss-test-web.build-test-results-tab`;

console.log('================ CYPRESS TEST SUMMARY ================');
console.log(`Status       : ${status}`);
console.log(`Total Tests  : ${total}`);
console.log(`Passed       : ${passed}`);
console.log(`Failed       : ${failures}`);
console.log('-----------------------------------------------------');
console.log('Failed Test Cases:');

if (failedTests.length > 0) {
  failedTests.forEach(t => console.log(t));
} else {
  console.log('None 🎉');
}

console.log('-----------------------------------------------------');
console.log('Azure DevOps Test Results Link:');
console.log(testResultsUrl);
console.log('=====================================================');

if (previewOnly) {
  console.log('PREVIEW_ONLY=true → Skipping Teams notification');
  process.exit(0);
}

// ---- SEND TO TEAMS ----
if (!webhookUrl) {
  console.error('TEAMS_WEBHOOK_URL is missing');
  process.exit(1);
}

const message = {
  "@type": "MessageCard",
  "@context": "http://schema.org/extensions",
  "summary": "Cypress Test Results",
  "themeColor": failures > 0 ? "FF0000" : "00FF00",
  "title": "🚀 Cypress E2E Test Results",
  "sections": [
    {
      "facts": [
        { "name": "Status", "value": status },
        { "name": "Total Tests", "value": total.toString() },
        { "name": "Passed", "value": passed.toString() },
        { "name": "Failed", "value": failures.toString() }
      ],
      "markdown": true
    },
    {
      "title": "❌ Failed Test Cases",
      "text": failedTests.length > 0 ? failedTests.join('\n') : 'None 🎉',
      "markdown": true
    },
    {
      "text": `🔗 [View Azure DevOps Test Results](${testResultsUrl})`,
      "markdown": true
    }
  ]
};

axios.post(webhookUrl, message)
  .then(() => console.log('Cypress results sent to Teams'))
  .catch(err => {
    console.error('Failed to send Teams message', err.message);
    process.exit(1);
  });